import { Application } from '@webviewjs/webview'

const app = new Application()

const window = app.createBrowserWindow({
  title: 'Kim',
  width: 1100,
  height: 800,
})

const webview = window.createWebview({
  url: 'http://127.0.0.1:5173',
  enableDevtools: true,

  // The bridge is available to page code, so keep navigation local.
  navigationHandler(url) {
    try {
      return new URL(url).origin === 'http://127.0.0.1:5173'
    } catch {
      return false
    }
  },
  newWindowHandler: () => false,
})

webview.expose('kim', {
  status: () => 'Connected to Kim’s window process.',
  async serverHealth() {
    const response = await fetch('http://127.0.0.1:4317/health', {
      signal: AbortSignal.timeout(2000),
    })

    if (!response.ok) {
      throw new Error(`Kim server returned HTTP ${response.status}`)
    }

    return response.text()
  },
})

app.run()
