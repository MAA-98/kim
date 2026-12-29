import type { Action, ActionResponse } from '@kim/shared'

declare global {
  interface Window {
    kim?: {
      sendAction: (action: Action) => Promise<ActionResponse>
      chooseDirectory: () => Promise<string | null>
      startSessionEvents: () => Promise<boolean>
      newRunId: () => Promise<string>
    }
  }
}

export {}
