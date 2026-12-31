#!/usr/bin/env node
import { join } from 'node:path'
import { homedir } from 'node:os'

import { Command } from 'commander'

import { startUnsecuredSocketServer } from './infrastructure/server/server.js'
import { createSessionRegistry } from './infrastructure/executor/create-session.js'
import { createSessionEventStream } from './infrastructure/server/session-event-stream.js'
import { openWindow } from './infrastructure/executor/open-window.js'
import { createJsonApiHandlers } from './application/create-json-api-handlers.js'

// -----------------------------------------------------------------------------
// Paths
// -----------------------------------------------------------------------------
const runtimeDirectory = join(homedir(), '.kim-runtime')
/** Absolute socket path shared by the server and local clients. */
export const kimSocketPath = join(runtimeDirectory, 'server.sock')

// -----------------------------------------------------------------------------
// Deps
// -----------------------------------------------------------------------------
const sessionEventStream = createSessionEventStream()
const sessionRegistry = createSessionRegistry(sessionEventStream.publish)
const handlers = createJsonApiHandlers({
  createSession: sessionRegistry.createSession,
  openWindow: () => openWindow(kimSocketPath),
  startPrompt: sessionRegistry.startPrompt,
})

const program = new Command()

program
  .name('kim')
  .version('0.0.0')
  .description('An AI service server.')
  .command('start')
  .description('Start the Kim server')
  .action(() => {
    const server = startUnsecuredSocketServer(
      kimSocketPath,
      sessionEventStream,
      handlers,
    )

    server.once('close', () => {
      sessionRegistry.dispose()
    })
  })

await program.parseAsync(process.argv)
