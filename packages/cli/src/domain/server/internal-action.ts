import type { Action } from '@kim/shared'

export type InternalAction = {
  readonly type: 'session-created'
  readonly sessionId: string
  readonly workingDirectory: string
}

export type ServerAction = Action | InternalAction
