/**
 * Kim's local HTTP server.
 *
 * The server accepts HTTP requests over a Unix-domain socket. The local
 * transport module prepares the socket's directory and describes its
 * security boundary.
 *
 * Currently, GET /health is the only route. It confirms that the server can
 * handle a request; it does not check agent or model-provider readiness.
 *
 * @module
 */
import { createServer } from 'node:http'

import { prepareKimSocketDirectory } from './local-transport/socket.js'
import type { EffectExecutor } from '../execute-effect.js'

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
 *
 * @param socketPath - Absolute path on which the server will listen.
 * @param commandExecutor
 * @throws If directory preparation or listener setup fails synchronously.
 */
export function startUnsecuredSocketServer(
  socketPath: string,
  commandExecutor: EffectExecutor,
) {
  prepareKimSocketDirectory(socketPath)

  const server = createServer((request, response) => {
    if (request.method === 'POST' && request.url === '/new-window') {
      // No request body is needed; discard any body sent by the client.
      request.resume()
      
      void (async () => {
        await commandExecutor({ type: 'new-window' })
        
        response.writeHead(202)
        response.end()
      })().catch((error: unknown) => {
        console.error('Could not open window:', error)
        
        if (!response.destroyed && !response.writableEnded) {
          response.writeHead(500)
          response.end()
        }
      })
      
      return
    }

    if (request.method === 'GET' && request.url === '/health') {
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ status: 'ok' }))
      return
    }

    response.writeHead(404)
    response.end()
  })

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
}
