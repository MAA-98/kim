import { BrowserView } from 'electrobun/main'
import {
  apiContracts,
  type CreateSessionRequest,
  type CreateSessionResponse,
  type StartPromptRequest,
  type StartPromptResponse,
} from '@kim/shared'
import type { KimRPC } from '../../shared/kim-rpc'
import { randomUUID } from 'node:crypto'


type Dependencies = {
  chooseDirectory: () => Promise<string | null>
  createSession: (body: CreateSessionRequest) => Promise<CreateSessionResponse>
  serverReady: Promise<void>
  startPrompt: (body: StartPromptRequest) => Promise<StartPromptResponse>
  startSessionEvents: () => Promise<boolean>
}

export const createKimRpc = ({
  chooseDirectory,
  createSession,
  serverReady,
  startPrompt,
  startSessionEvents,
}: Dependencies) =>
  BrowserView.defineRPC<KimRPC>({
    handlers: {
      requests: {
        chooseDirectory,
        createSession: async (body) => {
          await serverReady
          return createSession(body)
        },
        newRunId: () => randomUUID(),
        startPrompt: async (body) => {
          const validatedBody = apiContracts.startPrompt.body.parse(body)
          await serverReady
          return startPrompt(validatedBody)
        },
        startSessionEvents: async () => {
          await serverReady
          return startSessionEvents()
        },
      },
      messages: {},
    },
  })
