import type { Effect } from '../domain/server/effect.js'
import type { DispatchResult, Result } from '@kim/funtime'
import type {
  EffectExecutor,
} from '../domain/server/effect-executor.js'
import type { ExecutionEvent } from '@kim/shared'

type ExecutionResult = Result<ExecutionEvent, unknown>

type EffectPair = {
  readonly effect: Effect
  readonly result: ExecutionResult
}

type Capture = {
  effects: Promise<readonly EffectPair[]>
}

/**
 * Queues effects for serial execution and lets a caller observe the batch
 * enqueued synchronously during a dispatch.
 *
 * Observing a dispatch does not execute its effects a second time.
 */
export const createEffectAdapter = (
  executeEffect: EffectExecutor,
  onEffectResult: (
    effect: Effect,
    result: ExecutionResult,
  ) => void,
) => {
  // The end of the work scheduled so far. Initially, there is no work to
  // wait for, so this promise is already fulfilled and returns `void`.
  //
  // Example: after scheduling effects A and B, the chain looks like:
  //   initial promise → execute A → execute B
  //
  // The queue points to the end of that chain, so the next effect waits for B.
  // NOTE: Does not handle the results of effects, only holds the execution of
  // a job.
  let queue: Promise<void> = Promise.resolve()
  // Promise for all pairs of effect pairs, exists only while a dispatch is
  // being observed.
  let currentCapture: Capture | 'not-observing' = 'not-observing'

  /**
   * Enqueue handler for `Runtime` type.
   *
   * Schedules jobs in `queue` to execute effects in their order and record
   * effect results. Adds `currentCapture` the final pairs of the effects and
   * results.
   */
  const enqueueEffects = (effects: readonly Effect[]): void => {
    const results: EffectPair[] | undefined =
      currentCapture === 'not-observing' ? undefined : []

    for (const effect of effects) {
      queue = queue.then(async (): Promise<void> => {
        try {
          const result = await executeEffect(effect)
          onEffectResult(effect, result)
          results?.push({ effect, result })
        } catch (error) {
          results?.push({ effect, result: { ok: false, error } })
        }
      })
    }

    if (currentCapture !== 'not-observing' && results !== undefined) {
      currentCapture.effects =
        effects.length === 0 ? Promise.resolve([]) : queue.then(() => results)
    }
  }

  /**
   * Captures the batch enqueued during this synchronous dispatch.
   *
   * If no batch is captured, effects resolves to an empty array. This also
   * means an empty array cannot distinguish an empty batch from no batch.
   * Assumes dispatch calls enqueueEffects at most once.
   */
  const observeDispatch = (
    dispatch: () => DispatchResult,
  ): {
    readonly dispatchResult: DispatchResult
    readonly observed: Promise<readonly EffectPair[]>
  } => {
    // If dispatch doesn't enqueue a batch, the observed result is an empty array.
    const capture: Capture = { effects: Promise.resolve([]) }
    const previousCapture = currentCapture
    currentCapture = capture

    try {
      const result = dispatch()
      return { dispatchResult: result, observed: capture.effects }
    } finally {
      // Restore the previous capture even if dispatch throws.
      currentCapture = previousCapture
    }
  }

  return { enqueueEffects, observeDispatch }
}
