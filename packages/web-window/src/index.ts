import { request } from 'node:http'
import { realpath } from 'node:fs/promises'
import { join } from 'node:path'

import { Application } from '@webviewjs/webview'

import { createStaticAssetHandler } from './create-static-asset-handler.js'

const app = new Application()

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
    return new Promise<null>((resolve, reject) => {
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
          signal: AbortSignal.timeout(30_000),
        },
        (response) => {
          const status = response.statusCode ?? 0

          // The client only needs the status, not the response body.
          response.resume()
          response.on('error', reject)

          response.on('end', () => {
            if (status < 200 || status >= 300) {
              reject(new Error(`Kim server returned HTTP ${status}`))
              return
            }

            resolve(null)
          })
        },
      )

      req.on('error', reject)
      req.end(body)
    })
  },
})

app.run()
