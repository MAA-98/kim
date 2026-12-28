import { ActionSchema, type Action, type ActionResponse } from '@kim/shared'

export type Command = {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly run: () => Promise<void>
}

type CommandDependencies = {
  readonly sendAction: (action: Action) => Promise<ActionResponse>
  readonly getWorkingDirectory: () => Promise<string | null>
}

export const createCommands = ({
  sendAction,
  getWorkingDirectory,
}: CommandDependencies): readonly Command[] => [
  {
    id: 'open-new-window',
    name: 'Open new window',
    description: 'Open another Kim window.',
    run: async () => {
      await sendAction({ type: 'open-new-window' })
    },
  },
  {
    id: 'open-new-session',
    name: 'Open new session',
    description: 'Create a session in a working directory.',
    run: async () => {
      const workingDirectory = await getWorkingDirectory()
      if (workingDirectory === null) return

      const action = ActionSchema.parse({
        type: 'create-new-session',
        workingDirectory,
      })

      const response = await sendAction(action)
      const created = response.effects.find(
        (effect) => effect.type === 'session-created',
      )

      if (!created) {
        throw new Error('Session creation did not return a session ID')
      }

      console.log(created.sessionId)

      // Later: load the session contents using created.sessionId.
    },
  },
]
