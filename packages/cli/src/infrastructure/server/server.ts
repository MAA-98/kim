/**
 * Kim's local HTTP server.
 *
 * The server accepts HTTP requests over a Unix-domain socket. The local
 * transport module prepares the socket's directory and describes its
 * security boundary.
 *
 * @module
 */
import { createServer } from 'node:http'

import express, { type ErrorRequestHandler } from 'express'

import { apiContracts } from '@kim/shared'

import { prepareKimSocketPath } from './prepare-socket-path.js'
import type { createSessionEventStream } from './session-event-stream.js'
import type { JsonApiHandlers } from '../../application/json-api-handlers.js'
import { createJsonApiRouter } from './create-json-api-router.js'

/**
 * Starts Kim's local HTTP server on the supplied Unix-domain socket.
 *
 * The socket directory provides a per-user filesystem boundary, but the
 * server does not authenticate or authorize individual client processes.
 *
 * The path must be inside a dedicated directory managed exclusively by Kim:
 * preparation checks the directory and removes its ACL.
 *
 * This function returns before the server is necessarily listening.
 * Server errors are logged and set the process exit code to 1. Once
 * listening, SIGINT and SIGTERM initiate shutdown.
 */
export function startUnsecuredSocketServer(
  socketPath: string,
  sessionEventStream: ReturnType<typeof createSessionEventStream>,
  handlers: JsonApiHandlers,
) {
  prepareKimSocketPath(socketPath)
  
  const app = express()

  app.get(apiContracts.events.path, (_request, response) => {
    sessionEventStream.connect(response)
  })

  app.use(createJsonApiRouter(handlers))

  app.use((_request, response) => {
    response.status(404).end()
  })

  const errorHandler: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    next,
  ) => {
    if (response.headersSent) {
      next(error)
      return
    }

    if (response.destroyed || response.writableEnded) return

    const type =
      typeof error === 'object' && error !== null && 'type' in error
        ? error.type
        : undefined

    if (type === 'entity.parse.failed') {
      response.status(400).send('Invalid JSON')
      return
    }

    if (type === 'entity.too.large') {
      response.status(413).end()
      return
    }

    if (type === 'encoding.unsupported' || type === 'charset.unsupported') {
      response.status(415).send('Unsupported request encoding')
      return
    }

    console.error('Could not handle request:', error)
    response.status(500).send('Could not handle request')
  }

  app.use(errorHandler)

  const server = createServer(app)

  // Record listener errors without forcing the process to exit immediately.
  server.on('error', (error) => {
    console.error('Kim server failed:', error.message)
    process.exitCode = 1
  })

  server.listen(socketPath, () => {
    console.log(`Kim server listening on Unix socket: ${socketPath}`)

    // Shutdown requests may arrive while shutdown is already in progress.
    // Initiate closure only once.
    let closing = false
    const shutdown = (exitCode: number) => {
      if (closing) return
      closing = true

      sessionEventStream.close()
      // Stop accepting connections and wait for active requests to finish.
      // There is currently no shutdown timeout.
      server.close((error) => {
        if (error) {
          console.error('Kim server shutdown failed:', error.message)
          process.exitCode = 1
          return
        }

        process.exitCode = exitCode
      })
    }

    // Signal Handling
    // Use conventional shell exit codes: 128 + the signal number.
    process.once('SIGINT', () => shutdown(130))
    process.once('SIGTERM', () => shutdown(143))
  })

  return server
}
