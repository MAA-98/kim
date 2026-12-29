export type Maybe<T> = { readonly just: T } | { readonly nothing: null }
export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E }

/**
 * A state decision and effects. `just` accepts the action, even when it
 * contains the current state; `nothing` rejects it. Either can have effects.
 */
export type Reducer<State, Action, Effect> = (
  state: State,
  action: Action,
) => {
  readonly value: Maybe<State>
  readonly effects: readonly Effect[]
}

export type ApplyResult = 'accepted' | 'rejected'

/**
 * The outcome of applying an action, not the outcome of its effects.
 */
export type DispatchResult = Result<
  ApplyResult,
  | { readonly type: 'dispatchInProgress' }
  | { readonly type: 'reducerUnexpectedThrow' }
>

export type Store<State, Action> = {
  readonly getState: () => State
  readonly subscribeSyncStateChange: (listener: () => void) => () => void
  readonly syncDispatch: (action: Action) => DispatchResult
}

/**
 * Creates a synchronous store with one authoritative state value.
 *
 * @remarks
 * State, actions, and effects must be treated as immutable. `getState` returns
 * the stored state, not a copy. State-change detection uses `Object.is`:
 * an accepted action returning the same object does not notify listeners.
 *
 * Dispatch is non-reentrant, including while listeners and `enqueueEffects`
 * are running. A nested dispatch returns error value `dispatchInProgress`.
 *
 * For a successful reducer call, dispatch proceeds in this order:
 * 1. Accept the returned state, or leave state unchanged if rejected.
 * 2. Notify listeners synchronously if the accepted state changed.
 * 3. Enqueue the returned effects, including for rejected actions.
 *
 * Listeners added during notification wait until the next state change.
 * Listeners removed before their turn are not called.
 *
 * A reducer throw is reported and returns `reducerUnexpectedThrow`. Listener
 * and enqueue throws are reported but do not change the dispatch result. Throws
 * from `onProgrammingError` are ignored.
 *
 * An `accepted` result describes reducer acceptance only. It does not mean
 * effects were successfully enqueued or completed.
 *
 * @param initialState - The state before the first dispatch.
 * @param reducer - A pure, non-throwing function that returns a state decision
 * and effects.
 * @param enqueueEffects - A non-blocking, non-throwing function that schedules
 * effects. It is called synchronously, including for an empty effect list.
 * @param onProgrammingError - Reports unexpected synchronous throws from the
 * reducer, listeners, or `enqueueEffects`.
 * @returns A store with a synchronous state getter, subscription, and dispatch.
 */
export const createStore = <State, Action, Effect>(
  initialState: State,
  reducer: Reducer<State, Action, Effect>,
  enqueueEffects: (effects: readonly Effect[]) => void,
  onProgrammingError: (error: unknown) => void,
): Store<State, Action> => {
  let state = initialState
  let dispatching = false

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
      let output: ReturnType<Reducer<State, Action, Effect>>

      try {
        output = reducer(previousState, action)
      } catch (error) {
        reportUnexpectedError(error)
        return { ok: false, error: { type: 'reducerUnexpectedThrow' } }
      }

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
