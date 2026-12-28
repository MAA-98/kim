import type { Reducer } from '../../domain/server/reducer.js'

export type ApplyResult = 'accepted' | 'rejected'

export type DispatchResult =
  | { readonly ok: true; readonly value: ApplyResult }
  | {
      readonly ok: false
      readonly error: { readonly type: 'dispatchInProgress' }
    }

export type Runtime<State, Action> = {
  readonly getState: () => State
  readonly subscribeSyncStateChange: (listener: () => void) => () => void
  readonly syncDispatch: (action: Action) => DispatchResult
}

/**
 * Creates a runtime with one authoritative state.
 *
 * The reducer must be pure and must not throw. State snapshots, actions, and
 * effects must be treated as immutable.
 *
 * enqueueEffects must return quickly and handle effect execution and expected
 * failures itself. onProgrammingError reports unexpected callback exceptions.
 */
export const createRuntime = <State, Action, Effect>(
  initialState: State,
  reducer: Reducer<State, Action, Effect>,
  enqueueEffects: (effects: readonly Effect[]) => void,
  onProgrammingError: (error: unknown) => void,
): Runtime<State, Action> => {
  let state = initialState
  let dispatching = false

  // Wrapping listeners lets the same function be subscribed more than once.
  const subscriptions = new Set<{ readonly listener: () => void }>()

  const reportUnexpectedError = (error: unknown): void => {
    try {
      onProgrammingError(error)
    } catch {
      // Error reporting must not interrupt dispatch.
    }
  }

  const subscribeSyncStateChange = (listener: () => void): (() => void) => {
    const subscription = { listener }
    subscriptions.add(subscription)

    return () => {
      subscriptions.delete(subscription)
    }
  }

  const syncDispatch = (action: Action): DispatchResult => {
    if (dispatching) {
      return {
        ok: false,
        error: { type: 'dispatchInProgress' },
      }
    }

    dispatching = true

    try {
      const previousState = state
      const output = reducer(previousState, action)

      let result: ApplyResult = 'rejected'

      if ('just' in output.value) {
        state = output.value.just
        result = 'accepted'
        
        if (!Object.is(previousState, state)) {
          // Subscriptions added during notification wait for the next change.
          const currentSubscriptions = [...subscriptions]

          for (const subscription of currentSubscriptions) {
            // An earlier listener may have unsubscribed this one.
            if (!subscriptions.has(subscription)) continue

            try {
              subscription.listener()
            } catch (error) {
              reportUnexpectedError(error)
            }
          }
        }
      }

      // Rejected actions may emit effects too.
      try {
        enqueueEffects(output.effects)
      } catch (error) {
        reportUnexpectedError(error)
      }

      return { ok: true, value: result }
    } finally {
      dispatching = false
    }
  }

  return {
    getState: () => state,
    subscribeSyncStateChange,
    syncDispatch,
  }
}
