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

import { ActionSchema } from '@kim/shared'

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
 * @param effectExecutor
 * @throws If directory preparation or listener setup fails synchronously.
 */
export function startUnsecuredSocketServer(
  socketPath: string,
  effectExecutor: EffectExecutor,
) {
  prepareKimSocketDirectory(socketPath)

  const server = createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/health') {
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ status: 'ok' }))
      return
    }
    
    if (request.method === 'POST' && request.url === '/action') {
      const chunks: Buffer[] = []
      let size = 0
      let tooLarge = false

      request.on('data', (chunk: Buffer) => {
        if (tooLarge) return

        size += chunk.length

        if (size > 64 * 1024) {
          tooLarge = true
          response.writeHead(413)
          response.end()
          return
        }

        chunks.push(chunk)
      })

      request.on('error', (error) => {
        console.error('Could not read action:', error)

        if (!response.destroyed && !response.writableEnded) {
          response.writeHead(400)
          response.end()
        }
      })

      request.on('end', () => {
        if (tooLarge || response.destroyed || response.writableEnded) return

        let body: unknown

        try {
          body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        } catch {
          response.writeHead(400)
          response.end('Invalid JSON')
          return
        }

        const result = ActionSchema.safeParse(body)

        if (!result.success) {
          response.writeHead(400)
          response.end('Invalid action')
          return
        }
        
        switch (result.data.type) {
          case 'create-session':
            response.writeHead(501)
            response.end('Creating sessions is not implemented yet')
            return

          case 'open-new-window':
            void (async () => {
              try {
                await effectExecutor({ type: 'open-new-window' })

                if (!response.destroyed && !response.writableEnded) {
                  response.writeHead(202)
                  response.end()
                }
              } catch (error: unknown) {
                console.error('Could not execute action:', error)

                if (!response.destroyed && !response.writableEnded) {
                  response.writeHead(500)
                  response.end()
                }
              }
            })()
            return

          default: {
            const unhandledAction: never = result.data
            console.error('Unhandled action:', unhandledAction)
            response.writeHead(501)
            response.end('Action is not implemented')
          }
        }
      })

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
