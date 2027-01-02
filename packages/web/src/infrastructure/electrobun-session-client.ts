import { Electroview } from 'electrobun/view'
import type { SessionEvent } from '@kim/shared'
import type { KimRPC } from '../../../desktop/src/shared/kim-rpc'

export const createElectrobunSessionClient = () => {
  const sessionEventListeners = new Set<(event: SessionEvent) => void>()
  const streamClosedListeners = new Set<() => void>()
  
  const rpc = Electroview.defineRPC<KimRPC>({
    maxRequestTime: 50_000,
    handlers: {
      requests: {},
      messages: {
        sessionEvent: (event) => {
          sessionEventListeners.forEach((listener) => listener(event))
        },
        sessionStreamClosed: () => {
          streamClosedListeners.forEach((listener) => listener())
        },
      },
    },
  })

  new Electroview({ rpc })

  return {
    chooseDirectory: () =>
      rpc.request.chooseDirectory({}, { maxRequestTime: Infinity }),
    createSession: (body: Parameters<typeof rpc.request.createSession>[0]) =>
      rpc.request.createSession(body),
    newRunId: () => rpc.request.newRunId({}),
    startPrompt: (body: Parameters<typeof rpc.request.startPrompt>[0]) =>
      rpc.request.startPrompt(body),
    startSessionEvents: () => rpc.request.startSessionEvents({}),

    onSessionEvent: (listener: (event: SessionEvent) => void) => {
      sessionEventListeners.add(listener)
      return () => {
        sessionEventListeners.delete(listener)
      }
    },

    onSessionStreamClosed: (listener: () => void) => {
      streamClosedListeners.add(listener)
      return () => {
        streamClosedListeners.delete(listener)
      }
    },
  }
}
