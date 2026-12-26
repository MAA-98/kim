import type { Action } from '@kim/shared'

declare global {
  interface Window {
    kim?: {
      sendAction: (action: Action) => Promise<null>
    }
  }
}

export {}
