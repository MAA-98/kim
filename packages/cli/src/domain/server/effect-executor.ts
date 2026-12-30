import type { Effect } from './effect.js'
import type { ExecutionEvent } from '@kim/shared'
import type { Result } from  '@kim/funtime'

/**
 * Executes an effect and returns an event describing the outcome.
 * 
 * An error is kept as unknown because JavaScript allows any value to be thrown.
 * An error doesn’t necessarily mean nothing happened: an effect could fail
 * after performing part of its work.
 */
export type EffectExecutor = (effect: Effect) =>
  Promise<Result<ExecutionEvent, unknown>>
