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

import {NewChatWindowCommandSchema, NewProvidersWindowCommandSchema} from '../../domain/command.js'
import { readJsonBody } from './read-json-body.js'
import { prepareKimSocketDirectory } from './local-transport/socket.js'
import type {CommandExecutor} from "../../application/execute-command.js";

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
 *
 * @throws If directory preparation or listener setup fails synchronously.
 */
export function startUnsecuredSocketServer(
    socketPath: string,
    commandExecutor: CommandExecutor,
) {
    prepareKimSocketDirectory(socketPath)

    const server = createServer((request, response) => {
        const commandSchema =
            request.url === '/commands/new-chat-window'
                ? NewChatWindowCommandSchema
                : request.url === '/commands/new-providers-window'
                    ? NewProvidersWindowCommandSchema
                    : undefined

        if (request.method === 'POST' && commandSchema) {
            void (async () => {
                const contentType = request.headers['content-type']
                    ?.split(';', 1)[0]
                    ?.trim()
                    .toLowerCase()

                if (contentType !== 'application/json') {
                    response.writeHead(415, { Connection: 'close' })
                    response.end()
                    return
                }

                const body = await readJsonBody(request)

                if (!body.ok) {
                    response.writeHead(
                        body.status,
                        body.status === 413 ? { Connection: 'close' } : {},
                    )
                    response.end()
                    return
                }

                const result = commandSchema.safeParse(body.value)

                if (!result.success) {
                    response.writeHead(400)
                    response.end()
                    return
                }

                await commandExecutor(result.data)

                response.writeHead(202)
                response.end()
            })().catch((error: unknown) => {
                console.error('Command request failed:', error)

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