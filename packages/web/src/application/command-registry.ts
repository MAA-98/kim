import {
  apiContracts,
  type CreateSessionRequest,
  type CreateSessionResponse,
} from '@kim/shared'

export type Command = {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly run: () => Promise<void>
}

type CommandDependencies = {
  readonly getWorkingDirectory: () => Promise<string | null>
  readonly createSession: (
    body: CreateSessionRequest,
  ) => Promise<CreateSessionResponse>
  readonly onSessionCreated: (sessionId: string) => void
}

export const createCommands = ({
  getWorkingDirectory,
  createSession,
  onSessionCreated,
}: CommandDependencies): readonly Command[] => [
  {
    id: 'open-new-session',
    name: 'Open new session',
    description: 'Create a session in a working directory.',
    run: async () => {
      const workingDirectory = await getWorkingDirectory()
      if (workingDirectory === null) return

      const body = { workingDirectory }
      apiContracts.createSession.body.parse(body)

      const { sessionId } = await createSession(body)
      onSessionCreated(sessionId)
    },
  },
]
