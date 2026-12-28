import { openWindow } from './open-window.js'
import type { EffectExecutor } from '../../../domain/server/effect-executor.js'

export const createEffectExecutor =
  ({
    socketPath,
    createSession,
  }: {
    socketPath: string
    createSession: (workingDirectory: string) => Promise<string>
  }): EffectExecutor =>
  async (effect) => {
    try {
      switch (effect.type) {
        case 'open-new-window':
          await openWindow(socketPath)
          return { ok: true, value: { type: 'new-window-process-started' } }

        case 'create-new-session': {
          const sessionId = await createSession(effect.workingDirectory)
          return { ok: true, value: { type: 'session-created', sessionId } }
        }

        default: {
          const unhandled: never = effect
          throw new Error(`Unhandled effect: ${JSON.stringify(unhandled)}`)
        }
      }
    } catch (error) {
      // Convert execution failures, including unexpected thrown values, to results.
      return { ok: false, error }
    }
  }
