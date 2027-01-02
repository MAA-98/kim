import { startKim } from './application/start-kim'
import { ensureKimServer } from './ensure-kim-server'
import { createMainWindow } from './infrastructure/main-window'
import { createStartupTray } from './infrastructure/startup-tray'
import { chooseDirectory } from './infrastructure/choose-directory'
import { createKimRpc } from './infrastructure/kim-rpc'
import { socketPath } from './infrastructure/kim-runtime'
import { createKimServerClient } from './infrastructure/kim-server-client'
import { createSessionEventStream } from './infrastructure/session-event-stream.ts'

const { setStartupStatus } = createStartupTray()
const serverReady = ensureKimServer()

void startKim({
  ensureKimServer: () => serverReady,
  setStartupStatus,
  reportError: (error) => console.error('Could not start Kim server:', error),
})

const serverClient = createKimServerClient(socketPath)

const sessionEventStream = createSessionEventStream({
  socketPath,
  onSessionEvent: (event) => rpc.send.sessionEvent(event),
  onSessionStreamClosed: () => rpc.send.sessionStreamClosed({}),
})

const rpc = createKimRpc({
  chooseDirectory,
  createSession: serverClient.createSession,
  startPrompt: serverClient.startPrompt,
  serverReady,
  startSessionEvents: sessionEventStream.startSessionEvents,
})

const mainWindow = createMainWindow(rpc)

mainWindow.on('close', () => {
  sessionEventStream.close()
})

console.log('Kim app started!')