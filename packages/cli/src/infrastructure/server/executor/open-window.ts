import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Window is opened and managed by a separate Node process.
export const openWindow = (socketPath: string): Promise<void> =>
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
