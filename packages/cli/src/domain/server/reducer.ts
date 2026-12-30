import type { State } from './state.js'
import type { ServerAction } from './internal-action.js'
import type { Effect } from './effect.js'
import type { Reducer } from '@kim/funtime'

export const reducer: Reducer<State, ServerAction, Effect> = (
  state: State,
  action: ServerAction,
) => {
  switch (action.type) {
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
