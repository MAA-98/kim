import { Tray } from 'electrobun/main'

import type { ServerStartupStatus } from '../application/start-kim'

export const createStartupTray = () => {
  const tray = new Tray({
    image: 'views://tray/tray-icon-disconnected.png',
    template: true,
    width: 16,
    height: 16,
  })

  const labels: Record<ServerStartupStatus, string> = {
    checking: 'Checking…',
    connected: 'Connected',
    failed: 'Failed',
  }

  const setStartupStatus = (status: ServerStartupStatus): void => {
    tray.setMenu([
      {
        type: 'normal',
        label: `Server startup: ${labels[status]}`,
        enabled: false,
      },
    ])
  }

  return { setStartupStatus }
}
