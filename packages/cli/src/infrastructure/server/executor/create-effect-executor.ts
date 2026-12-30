import type { EffectExecutor } from '../../../domain/server/effect-executor.js'

export const createEffectExecutor =
  ({
    startPrompt,
  }: {
    startPrompt: (sessionId: string, runId: string, text: string) => void
  }): EffectExecutor =>
  async (effect) => {
    try {
      switch (effect.type) {
        case 'start-prompt':
          startPrompt(effect.sessionId, effect.runId, effect.text)
          return { ok: true, value: { type: 'prompt-started' } }

        // default: {
        //   const unhandled: never = effect
        //   throw new Error(`Unhandled effect: ${JSON.stringify(unhandled)}`)
        // }
      }
    } catch (error) {
      // Convert execution failures, including unexpected thrown values, to results.
      return { ok: false, error }
    }
  }
