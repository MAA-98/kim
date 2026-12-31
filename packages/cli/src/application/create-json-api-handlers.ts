/**
 * Creates the implementations of Kim's JSON API operations.
 *
 * The handlers coordinate the supplied capabilities, such as creating a Pi
 * session or opening a window. They are independent of Node's HTTP request
 * and response objects; the HTTP adapter handles routing and validation.
 *
 * @module
 */
import type { JsonApiHandlers } from './json-api-handlers.js'

/**
 * Composes the capabilities needed to implement Kim's JSON API.
 */
export const createJsonApiHandlers = ({
  createSession,
  openWindow,
  startPrompt,
}: {
  createSession: (workingDirectory: string) => Promise<string>
  openWindow: () => Promise<void>
  startPrompt: (sessionId: string, runId: string, text: string) => void
}): JsonApiHandlers => ({
  health: async () => ({ status: 'ok' }),

  createSession: async ({ body }) => ({
    sessionId: await createSession(body.workingDirectory),
  }),

  openWindow: async () => {
    await openWindow()
    return { status: 'started' }
  },

  startPrompt: async ({ body }) => {
    startPrompt(body.sessionId, body.runId, body.text)
    return { status: 'accepted' }
  },
})
