import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { closeSync, openSync } from 'node:fs'
import { request } from 'node:http'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { socketPath } from './infrastructure/kim-runtime'

const logPath = join(homedir(), '.kim-server.log')

const isServerRunning = (): Promise<boolean> =>
  new Promise((resolve, reject) => {
    const req = request(
      {
        socketPath,
        path: '/health',
        method: 'GET',
        signal: AbortSignal.timeout(1000),
      },
      (response) => {
        response.resume()

        const status = response.statusCode ?? 0
        if (status < 200 || status >= 300) {
          reject(new Error(`Kim health check returned HTTP ${status}`))
          return
        }

        resolve(true)
      },
    )

    req.once('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT' || error.code === 'ECONNREFUSED') {
        resolve(false)
      } else {
        reject(error)
      }
    })

    req.end()
  })

export const ensureKimServer = async (): Promise<void> => {
  if (await isServerRunning()) return
  
  const node = process.env['KIM_NODE']
  const cli = process.env['KIM_CLI']
  const projectDirectory = process.env['KIM_PROJECT_DIRECTORY']

  if (
    !node ||
    !isAbsolute(node) ||
    !cli ||
    !isAbsolute(cli) ||
    !projectDirectory ||
    !isAbsolute(projectDirectory)
  ) {
    throw new Error(
      'Set KIM_NODE, KIM_CLI and KIM_PROJECT_DIRECTORY to absolute paths',
    )
  }

  const log = openSync(logPath, 'a', 0o600)

  try {
    const child = spawn(node, ['--enable-source-maps', cli, 'start'], {
      cwd: projectDirectory,
      detached: true,
      stdio: ['ignore', log, log],
    })

    await once(child, 'spawn')
    child.unref()
  } finally {
    closeSync(log)
  }

  for (let attempt = 0; attempt < 40; attempt++) {
    await delay(250)
    if (await isServerRunning()) return
  }

  throw new Error(`Kim server did not become healthy. Check ${logPath}`)
}
