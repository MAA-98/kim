import type { RPCSchema } from 'electrobun/view'
import type {
  CreateSessionRequest,
  CreateSessionResponse,
  SessionEvent,
  StartPromptRequest,
  StartPromptResponse,
} from '@kim/shared'

export type KimRPC = {
  bun: RPCSchema<{
    requests: {
      chooseDirectory: {
        params: {}
        response: string | null
      }
      createSession: {
        params: CreateSessionRequest
        response: CreateSessionResponse
      }
      newRunId: {
        params: {}
        response: string
      }
      startPrompt: {
        params: StartPromptRequest
        response: StartPromptResponse
      }
      startSessionEvents: {
        params: {}
        response: boolean
      }
    }
    messages: {}
  }>
  webview: RPCSchema<{
    requests: {}
    messages: {
      sessionEvent: SessionEvent
      sessionStreamClosed: {}
    }
  }>
}
