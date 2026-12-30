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

import { apiContracts } from '@kim/shared'

import { prepareKimSocketDirectory } from './local-transport/socket.js'
import type { createSessionEventStream } from './session-event-stream.js'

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
 * @param sessionEventStream
 * @param createSession
 * @param openWindow
 * @param startPrompt
 * @throws If directory preparation or listener setup fails synchronously.
 */
export function startUnsecuredSocketServer(
  socketPath: string,
  sessionEventStream: ReturnType<typeof createSessionEventStream>,
  createSession: (workingDirectory: string) => Promise<string>,
  openWindow: () => Promise<void>,
  startPrompt: (sessionId: string, runId: string, text: string) => void,
) {
  prepareKimSocketDirectory(socketPath)

  const server = createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/health') {
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ status: 'ok' }))
      return
    }

    if (request.method === 'GET' && request.url === '/events') {
      sessionEventStream.connect(response)
      return
    }
    
    if (
      request.method === apiContracts.openWindow.method &&
      request.url === apiContracts.openWindow.path
    ) {
      const timeout = setTimeout(() => {
        if (!response.destroyed && !response.writableEnded) {
          response.writeHead(504)
          response.end('Window creation timed out, but was not cancelled')
        }
      }, 30_000)

      response.once('close', () => clearTimeout(timeout))

      void (async () => {
        try {
          await openWindow()

          const responseBody = apiContracts.openWindow.response.parse({
            status: 'started',
          })

          if (response.destroyed || response.writableEnded) return

          response.writeHead(apiContracts.openWindow.successStatus, {
            'Content-Type': 'application/json',
          })
          response.end(JSON.stringify(responseBody))
        } catch (error) {
          console.error('Could not open window:', error)

          if (!response.destroyed && !response.writableEnded) {
            response.writeHead(500)
            response.end('Could not open window')
          }
        } finally {
          clearTimeout(timeout)
        }
      })()

      return
    }
    
    if (
      request.method === 'POST' &&
      (request.url === apiContracts.createSession.path ||
        request.url === apiContracts.startPrompt.path)
    ) {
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
        console.error('Could not read request:', error)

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
        
        if (request.url === apiContracts.createSession.path) {
          const result = apiContracts.createSession.body.safeParse(body)

          if (!result.success) {
            response.writeHead(400)
            response.end('Invalid session request')
            return
          }

          const timeout = setTimeout(() => {
            if (!response.destroyed && !response.writableEnded) {
              response.writeHead(504)
              response.end('Session creation timed out, but was not cancelled')
            }
          }, 30_000)

          response.once('close', () => clearTimeout(timeout))

          void (async () => {
            try {
              const sessionId = await createSession(
                result.data.workingDirectory,
              )
              const responseBody = apiContracts.createSession.response.parse({
                sessionId,
              })

              if (response.destroyed || response.writableEnded) return

              response.writeHead(apiContracts.createSession.successStatus, {
                'Content-Type': 'application/json',
              })
              response.end(JSON.stringify(responseBody))
            } catch (error) {
              console.error('Could not create session:', error)

              if (!response.destroyed && !response.writableEnded) {
                response.writeHead(500)
                response.end('Could not create session')
              }
            } finally {
              clearTimeout(timeout)
            }
          })()

          return
        }

        if (request.url === apiContracts.startPrompt.path) {
          const result = apiContracts.startPrompt.body.safeParse(body)

          if (!result.success) {
            response.writeHead(400)
            response.end('Invalid prompt request')
            return
          }

          try {
            const { sessionId, runId, text } = result.data
            startPrompt(sessionId, runId, text)

            const responseBody = apiContracts.startPrompt.response.parse({
              status: 'accepted',
            })

            response.writeHead(apiContracts.startPrompt.successStatus, {
              'Content-Type': 'application/json',
            })
            response.end(JSON.stringify(responseBody))
          } catch (error) {
            console.error('Could not start prompt:', error)
            response.writeHead(500)
            response.end('Could not start prompt')
          }

          return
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
