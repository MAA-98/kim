import { request } from 'node:http'
import type { ClientRequest } from 'node:http'
import { realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { randomUUID } from 'node:crypto'

import { Application } from '@webviewjs/webview'

import {
  type ActionResponse,
  ActionResponseSchema,
  SessionEventSchema,
} from '@kim/shared'

import { createStaticAssetHandler } from './create-static-asset-handler.js'

const app = new Application()

app.setMenu({
  items: [
    {
      label: 'Kim',
      submenu: {
        items: [{ role: 'quit' }],
      },
    },
    {
      label: 'Edit',
      submenu: {
        items: [
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' },
          { role: 'selectall' },
        ],
      },
    },
  ],
})

const window = app.createBrowserWindow({
  title: 'Kim',
  width: 1100,
  height: 800,
})

// --------------------------------------------------------------
// Argument handling
// --------------------------------------------------------------
const socketPath = process.argv[2]
if (!socketPath) {
  throw new Error('Missing Kim socket path')
}

// --------------------------------------------------------------
// Connect to React static assets
// --------------------------------------------------------------

// Relative to packages/cli/dist/window.js, not the launching directory.
const assetsDirectory = await realpath(
  join(import.meta.dirname, '../../web/dist'),
)
window.registerProtocol('app', createStaticAssetHandler(assetsDirectory))
const webview = window.createWebview({
  url: `app://localhost/index.html`,
  enableDevtools: true,

  // The bridge is available to page code, so keep navigation local.
  navigationHandler(url) {
    try {
      const target = new URL(url)

      return (
        target.protocol === 'app:' &&
        target.host === 'localhost' &&
        !target.username &&
        !target.password
      )
    } catch {
      return false
    }
  },
  newWindowHandler: () => false,
})

// --------------------------------------------------------------
// Connect to Kim server
// --------------------------------------------------------------

const execFileAsync = promisify(execFile)

const chooseDirectory = async (): Promise<string | null> => {
  const { stdout } = await execFileAsync('/usr/bin/osascript', [
    '-e',
    `try
      return POSIX path of (choose folder with prompt "Choose a working directory")
    on error message number errorNumber
      if errorNumber is -128 then return ""
      error message number errorNumber
    end try`,
  ])

  // Remove only osascript's final newline, not whitespace in the path.
  const directory = stdout.endsWith('\n') ? stdout.slice(0, -1) : stdout
  return directory === '' ? null : directory
}

let sessionEvents:
  { request: ClientRequest; ready: Promise<boolean> } | undefined

const sendToPage = (type: string, detail: unknown): void => {
  // Encode data as a JSON string literal, not executable JavaScript.
  const json = JSON.stringify(JSON.stringify(detail))
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  webview.evaluateScript(
    `window.dispatchEvent(new CustomEvent(${JSON.stringify(type)}, ` +
      `{ detail: JSON.parse(${json}) }))`,
  )
}

const startSessionEvents = (): Promise<boolean> => {
  if (sessionEvents) return sessionEvents.ready

  const req = request({ socketPath, path: '/events', method: 'GET' })

  const ready = new Promise<boolean>((resolve, reject) => {
    let connected = false
    let finished = false
    let buffer = ''

    const finish = (error: Error): void => {
      if (finished) return
      finished = true

      if (sessionEvents?.request === req) sessionEvents = undefined
      req.destroy()

      if (!connected) {
        reject(error)
      } else {
        sendToPage('kim:session-stream-closed', {
          message: 'The session event stream disconnected.',
        })
      }
    }

    req.once('error', finish)
    req.once('response', (response) => {
      if (response.statusCode !== 200) {
        finish(new Error(`Event stream returned HTTP ${response.statusCode}`))
        return
      }

      response.setEncoding('utf8')
      response.on('error', finish)
      response.on('end', () => finish(new Error('Event stream ended')))
      response.on('close', () => finish(new Error('Event stream closed')))

      response.on('data', (chunk: string) => {
        try {
          buffer += chunk

          // Kim currently emits one JSON data line per SSE frame.
          let boundary = buffer.indexOf('\n\n')
          while (boundary !== -1) {
            const frame = buffer.slice(0, boundary)
            buffer = buffer.slice(boundary + 2)

            if (frame.startsWith('data: ')) {
              const event = SessionEventSchema.parse(
                JSON.parse(frame.slice('data: '.length)),
              )
              sendToPage('kim:session-event', event)
            }

            boundary = buffer.indexOf('\n\n')
          }

          if (buffer.length > 1_000_000) {
            throw new Error('Event stream frame exceeded size limit')
          }
        } catch (error) {
          finish(error instanceof Error ? error : new Error(String(error)))
        }
      })

      connected = true
      resolve(true)
    })
  })

  sessionEvents = { request: req, ready }
  req.end()
  return ready
}

webview.expose('kim', {
  status: () => 'Connected to Kim’s window process.',
  serverHealth() {
    return new Promise<string>((resolve, reject) => {
      const req = request(
        {
          socketPath,
          path: '/health',
          method: 'GET',
          signal: AbortSignal.timeout(2000),
        },
        (response) => {
          let body = ''
          response.setEncoding('utf8')

          response.on('data', (chunk: string) => {
            body += chunk
          })

          response.on('error', reject)

          response.on('end', () => {
            const status = response.statusCode ?? 0

            if (status < 200 || status >= 300) {
              reject(new Error(`Kim server returned HTTP ${status}`))
              return
            }

            resolve(body)
          })
        },
      )

      req.on('error', reject)
      req.end()
    })
  },
  // WindowJS bridge forwards requests without validation
  sendAction(action: unknown) {
    return new Promise<ActionResponse>((resolve, reject) => {
      const body = JSON.stringify(action)

      if (body === undefined) {
        reject(new Error('Action cannot be serialized'))
        return
      }

      const req = request(
        {
          socketPath,
          path: '/action',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
          },
          signal: AbortSignal.timeout(35_000),
        },
        (response) => {
          const status = response.statusCode ?? 0
          let responseBody = ''

          response.setEncoding('utf8')
          response.on('data', (chunk: string) => {
            responseBody += chunk
          })
          response.on('error', reject)
          response.on('close', () => {
            if (!response.complete) {
              reject(new Error('Kim server response closed prematurely'))
            }
          })

          response.on('end', () => {
            if (status < 200 || status >= 300) {
              reject(new Error(`Kim server returned HTTP ${status}`))
              return
            }

            try {
              resolve(ActionResponseSchema.parse(JSON.parse(responseBody)))
            } catch (error) {
              reject(error)
            }
          })
        },
      )

      req.on('error', reject)
      req.end(body)
    })
  },
  chooseDirectory,
  startSessionEvents,
  newRunId: () => randomUUID(),
})

app.run()
