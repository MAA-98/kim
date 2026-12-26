import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import type { Effect } from '../domain/effect.js'

export type EffectExecutor = (command: Effect) => Promise<void>

// Window is opened and managed by a separate Node process.
const openWindow = (socketPath: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const windowModulePath = fileURLToPath(
      import.meta.resolve('@kim/web-window/window'),
    )
    const child = spawn(
      process.execPath,
      ['--enable-source-maps', windowModulePath, socketPath],
      { stdio: 'inherit' },
    )
    
    child.once('spawn', resolve)
    child.once('error', reject)
  })

export const createEffectExecutor = (socketPath: string): EffectExecutor =>
  async (command) => {
    switch (command.type) {
      case 'open-new-window':
        await openWindow(socketPath)
    }
    
    // const unhandled: never = command
    // throw new Error(`Unhandled command: ${JSON.stringify(unhandled)}`)
  }
