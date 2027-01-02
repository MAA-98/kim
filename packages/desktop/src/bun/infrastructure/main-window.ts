import { BrowserWindow } from 'electrobun/main'

import type { createKimRpc } from './kim-rpc'

export const createMainWindow = (rpc: ReturnType<typeof createKimRpc>) =>
  new BrowserWindow({
    title: 'Kim',
    url: 'views://mainview/index.html',
    frame: {
      width: 800,
      height: 800,
      x: 200,
      y: 200,
    },
    rpc,
    navigationRules: JSON.stringify(['^*', 'views://mainview/*']),
  })
