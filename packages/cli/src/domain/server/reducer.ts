import type { State } from './state.js'
import type { ServerAction } from './internal-action.js'
import type { Effect } from './effect.js'
import type { Reducer } from '@kim/funtime'

export const reducer: Reducer<State, ServerAction, Effect> = (
  state: State,
  action: ServerAction,
) => {
  switch (action.type) {
    case 'open-new-window':
      return {
        value: { just: state },
        effects: [{ type: 'open-new-window' }],
      }

    case 'create-new-session':
      return {
        value: { just: state },
        effects: [
          {
            type: 'create-new-session',
            workingDirectory: action.workingDirectory,
          },
        ],
      }

    case 'session-created':
      return {
        value: {
          just: {
            ...state,
            liveSessions: [
              ...state.liveSessions,
              {
                id: action.sessionId,
                workingDirectory: action.workingDirectory,
              },
            ],
          },
        },
        effects: [],
      }

    case 'start-prompt':
      return {
        value: { just: state },
        effects: [
          {
            type: 'start-prompt',
            sessionId: action.sessionId,
            runId: action.runId,
            text: action.text,
          },
        ],
      }
  }
}
