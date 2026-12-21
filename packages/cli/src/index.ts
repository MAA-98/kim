#!/usr/bin/env node
import { join } from 'node:path'
import { homedir } from 'node:os'

import { Command } from 'commander'

import { createCommandExecutor } from './infrastructure/execute-command.js'
import { startUnsecuredSocketServer } from './infrastructure/server/server.js'

// -----------------------------------------------------------------------
// File path configs
// -----------------------------------------------------------------------
const runtimeDirectory = join(homedir(), '.kim-runtime')
/** Absolute socket path shared by the server and local clients. */
export const kimSocketPath = join(runtimeDirectory, 'server.sock')

// -----------------------------------------------------------------------
// Deps
// -----------------------------------------------------------------------
const executeCommand = createCommandExecutor(kimSocketPath)

const program = new Command()

program.name('kim').description('An experimental persistent AI service')

program
  .command('start')
  .description('Start the Kim server')
  .action(() => startUnsecuredSocketServer(kimSocketPath, executeCommand))

await program.parseAsync(process.argv)
