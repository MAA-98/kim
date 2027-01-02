export type ServerStartupStatus = 'checking' | 'connected' | 'failed'

type Dependencies = {
  ensureKimServer: () => Promise<void>
  setStartupStatus: (status: ServerStartupStatus) => void
  reportError: (error: unknown) => void
}

export const startKim = async ({
  ensureKimServer,
  setStartupStatus,
  reportError,
}: Dependencies): Promise<void> => {
  setStartupStatus('checking')

  try {
    await ensureKimServer()
    setStartupStatus('connected')
  } catch (error: unknown) {
    setStartupStatus('failed')
    reportError(error)
  }
}
