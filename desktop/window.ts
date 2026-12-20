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
})

app.run()
