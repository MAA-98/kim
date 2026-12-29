#!/usr/bin/env node
import { join } from 'node:path'
import { homedir } from 'node:os'

import { Command } from 'commander'

import { createStore } from '@kim/funtime'

import { startUnsecuredSocketServer } from './infrastructure/server/server.js'
import { reducer } from './domain/server/reducer.js'
import { initialState } from './domain/server/state.js'
import { createEffectAdapter } from './application/effect-adapter.js'
import { createEffectExecutor } from './infrastructure/server/executor/create-effect-executor.js'
import { createSessionRegistry } from './infrastructure/server/executor/create-session.js'
import { createSessionEventStream } from './infrastructure/server/session-event-stream.js'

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
const effectExecutor = createEffectExecutor({
  socketPath: kimSocketPath,
  createSession: sessionRegistry.createSession,
  startPrompt: sessionRegistry.startPrompt,
})
const effectAdapter = createEffectAdapter(effectExecutor, (effect, result) => {
  if (
    effect.type !== 'create-new-session' ||
    !result.ok ||
    result.value.type !== 'session-created'
  ) {
    return
  }

  const dispatchResult = runtime.syncDispatch({
    type: 'session-created',
    sessionId: result.value.sessionId,
    workingDirectory: effect.workingDirectory,
  })

  if (!dispatchResult.ok || dispatchResult.value !== 'accepted') {
    throw new Error('Could not record the created session in server state')
  }
})
const runtime = createStore(
  initialState,
  reducer,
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
      sessionEventStream,
    )

    server.once('close', () => {
      sessionRegistry.dispose()
    })
  })

await program.parseAsync(process.argv)
