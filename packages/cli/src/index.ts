#!/usr/bin/env node
import { Command } from 'commander'

import { startUnsecuredSocketServer } from './infrastructure/server/server.ts'
import { join } from "node:path";
import { homedir } from "node:os";

// -----------------------------------------------------------------------
// File path configs
// -----------------------------------------------------------------------
const runtimeDirectory = join(homedir(), '.kim-runtime')
/** Absolute socket path shared by the server and local clients. */
export const kimSocketPath = join(runtimeDirectory, 'server.sock')

const program = new Command()

program
    .name('kim')
    .description('An experimental persistent AI service')

program
    .command('start')
    .description('Start the Kim server')
    .action(() => startUnsecuredSocketServer(kimSocketPath))

await program.parseAsync(process.argv)