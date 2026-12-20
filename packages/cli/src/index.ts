#!/usr/bin/env node
import { join } from "node:path";
import { homedir } from "node:os";
import { spawn } from "node:child_process";

import { Command } from 'commander'

import { createCommandExecutor } from './application/execute-command.js'
import { startUnsecuredSocketServer } from './infrastructure/server/server.js'

// -----------------------------------------------------------------------
// File path configs
// -----------------------------------------------------------------------
const runtimeDirectory = join(homedir(), '.kim-runtime')
/** Absolute socket path shared by the server and local clients. */
export const kimSocketPath = join(runtimeDirectory, 'server.sock')

// Window is opened and managed by a separate Node process.
const openWindow = (kind: 'chat' | 'providers'): Promise<void> =>
    new Promise((resolve, reject) => {
        const windowModulePath = join(import.meta.dirname, 'window.js')
        const child = spawn(
            process.execPath,
            ['--enable-source-maps', windowModulePath, kimSocketPath, kind],
            { stdio: 'inherit' },
        )

        child.once('spawn', resolve)
        child.once('error', reject)
    })

const executeCommand = createCommandExecutor({
    openChatWindow: () => openWindow('chat'),
    openProvidersWindow: () => openWindow('providers'),
})

const program = new Command()

program
    .name('kim')
    .description('An experimental persistent AI service')

program
    .command('start')
    .description('Start the Kim server')
    .action(() => startUnsecuredSocketServer(kimSocketPath, executeCommand))

await program.parseAsync(process.argv)