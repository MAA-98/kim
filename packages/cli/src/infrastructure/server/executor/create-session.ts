import { createAgentSession } from '@earendil-works/pi-coding-agent'

export const createSession = async (workingDirectory: string): Promise<string> => {
  const { session } = await createAgentSession({ cwd: workingDirectory })

  try {
    return session.sessionId
  } finally {
    session.dispose()
  }
}
