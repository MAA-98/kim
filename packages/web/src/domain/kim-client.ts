import type {
  CreateSessionRequest,
  CreateSessionResponse,
  SessionEvent,
  StartPromptRequest,
  StartPromptResponse,
} from '@kim/shared'

export type KimClient = {
  chooseDirectory: () => Promise<string | null>
  newRunId: () => Promise<string>

  createSession: (body: CreateSessionRequest) => Promise<CreateSessionResponse>

  startPrompt: (body: StartPromptRequest) => Promise<StartPromptResponse>

  startSessionEvents: () => Promise<boolean>
  onSessionEvent: (listener: (event: SessionEvent) => void) => () => void
  onSessionStreamClosed: (listener: () => void) => () => void
}

export type SessionChatClient = Pick<
  KimClient,
  | 'newRunId'
  | 'startSessionEvents'
  | 'startPrompt'
  | 'onSessionEvent'
  | 'onSessionStreamClosed'
>