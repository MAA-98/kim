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

// -----------------------------------------------------------------------------
// File path configs
// -----------------------------------------------------------------------------
const runtimeDirectory = join(homedir(), '.kim-runtime')
/** Absolute socket path shared by the server and local clients. */
export const kimSocketPath = join(runtimeDirectory, 'server.sock')

// -----------------------------------------------------------------------------
// Deps
// -----------------------------------------------------------------------------
const effectExecutor = createEffectExecutor(kimSocketPath)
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
  .description('An AI service server.')
  .command('start')
  .description('Start the Kim server')
  .action(() => startUnsecuredSocketServer(kimSocketPath, runtime, effectAdapter))

await program.parseAsync(process.argv)
