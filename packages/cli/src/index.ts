#!/usr/bin/env node
import { join } from 'node:path'
import { homedir } from 'node:os'

import { Command } from 'commander'

import { startUnsecuredSocketServer } from './infrastructure/server/server.js'
import { createRuntime } from './application/server-runtime/runtime.js'
import { reduceAction } from './domain/server/reducer.js'
import { initialState } from './domain/server/state.js'
import { createEffectAdapter } from './infrastructure/server/effect-adapter.js'
import { createEffectExecutor } from './infrastructure/server/executor/create-effect-executor.js'
import { createSessionRegistry } from './infrastructure/server/executor/create-session.js'

// -----------------------------------------------------------------------------
// File path configs
// -----------------------------------------------------------------------------
const runtimeDirectory = join(homedir(), '.kim-runtime')
/** Absolute socket path shared by the server and local clients. */
export const kimSocketPath = join(runtimeDirectory, 'server.sock')

// -----------------------------------------------------------------------------
// Deps
// -----------------------------------------------------------------------------
const sessionRegistry = createSessionRegistry()
const effectExecutor = createEffectExecutor({
  socketPath: kimSocketPath,
  createSession: sessionRegistry.createSession
})
const effectAdapter = createEffectAdapter(effectExecutor)
const runtime = createRuntime(
  initialState,
  reduceAction,
  effectAdapter.enqueueEffects,
  (error) => {
    console.error('Server runtime programming error:', error)
  },
)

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
      runtime,
      effectAdapter,
    )

    server.once('close', () => {
      sessionRegistry.dispose()
    })
  })

await program.parseAsync(process.argv)
