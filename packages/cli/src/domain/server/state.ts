import type { Session } from '../session.js'

export type State = {
  readonly liveSessions: readonly Session[]
}

export const initialState: State = {
  liveSessions: [],
}
