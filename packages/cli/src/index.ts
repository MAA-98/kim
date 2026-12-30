#!/usr/bin/env node
import { join } from 'node:path'
import { homedir } from 'node:os'

import { Command } from 'commander'

import { startUnsecuredSocketServer } from './infrastructure/server/server.js'
import { createSessionRegistry } from './infrastructure/server/executor/create-session.js'
import { createSessionEventStream } from './infrastructure/server/session-event-stream.js'
import { openWindow } from './infrastructure/server/executor/open-window.js'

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
      sessionRegistry.createSession,
      () => openWindow(kimSocketPath),
      sessionRegistry.startPrompt,
    )

    server.once('close', () => {
      sessionRegistry.dispose()
    })
  })

await program.parseAsync(process.argv)
