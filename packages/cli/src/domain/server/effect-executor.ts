import type { Effect } from './effect.js'
import type { EffectValue } from '@kim/shared'

/**
 * The outcome of executing one effect.
 *
 * A successful result describes what completed. An error is kept as unknown
 * because JavaScript allows any value to be thrown.
 */
export type ExecutionResult =
  | {
      readonly ok: true
      readonly value: EffectValue
    }
  | { readonly ok: false; readonly error: unknown }

/** Executes one effect and returns its outcome. */
export type EffectExecutor = (effect: Effect) => Promise<ExecutionResult>
