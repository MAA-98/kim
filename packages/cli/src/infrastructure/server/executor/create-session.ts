import { createAgentSession } from '@earendil-works/pi-coding-agent'

type Session = Awaited<ReturnType<typeof createAgentSession>>['session']

export const createSessionRegistry = () => {
  const sessions = new Map<string, Session>()
  let closed = false

  const createSession = async (workingDirectory: string): Promise<string> => {
    if (closed) throw new Error('Session registry is closed')

    const { session } = await createAgentSession({ cwd: workingDirectory })

    // Shutdown may have happened while the session was being created.
    if (closed) {
      session.dispose()
      throw new Error('Session registry is closed')
    }

    const sessionId = session.sessionId

    if (sessions.has(sessionId)) {
      session.dispose()
      throw new Error(`Session of same ID already exists: ${sessionId}`)
    }

    sessions.set(sessionId, session)
    return sessionId
  }

  const getSession = (sessionId: string): Session | undefined =>
    sessions.get(sessionId)

  const closeSession = (sessionId: string): void => {
    const session = sessions.get(sessionId)
    if (!session) return

    sessions.delete(sessionId)
    session.dispose()
  }

  const dispose = (): void => {
    closed = true
    for (const sessionId of sessions.keys()) closeSession(sessionId)
  }

  return { createSession, getSession, closeSession, dispose }
}