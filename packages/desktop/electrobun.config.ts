import type { ElectrobunConfig } from "electrobun";

export default {
  app: {
    name: 'hello-world',
    identifier: 'helloworld.electrobun.dev',
    version: '0.0.1',
  },
  build: {
    mainProcess: 'bun',
    bun: {
      entrypoint: 'src/bun/index.ts',
    },
    copy: {
      'web-dist': 'views/mainview',
      'assets/tray-icon-connected.png': 'views/tray/tray-icon-connected.png',
      'assets/tray-icon-disconnected.png':
        'views/tray/tray-icon-disconnected.png',
    },
    mac: {
      bundleCEF: false,
    },
    linux: {
      bundleCEF: false,
    },
    win: {
      bundleCEF: false,
    },
  },
} satisfies ElectrobunConfig
