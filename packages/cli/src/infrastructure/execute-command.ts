import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import type { Command } from '../domain/command.js'

export type CommandExecutor = (command: Command) => Promise<void>



// Window is opened and managed by a separate Node process.
const openWindow = (socketPath: string, kind: 'chat' | 'providers'): Promise<void> =>
  new Promise((resolve, reject) => {
    const windowModulePath = fileURLToPath(
      import.meta.resolve('@kim/web-window/window'),
    )
    const child = spawn(
      process.execPath,
      ['--enable-source-maps', windowModulePath, socketPath, kind],
      { stdio: 'inherit' },
    )
    
    child.once('spawn', resolve)
    child.once('error', reject)
  })

export const createCommandExecutor = (socketPath: string): CommandExecutor =>
  async (command) => {
    switch (command.type) {
      case 'new-chat-window':
        await openWindow(socketPath, 'chat')
        return

      case 'new-providers-window':
        await openWindow(socketPath, 'providers')
        return
    }

    const unhandled: never = command
    throw new Error(`Unhandled command: ${JSON.stringify(unhandled)}`)
  }
