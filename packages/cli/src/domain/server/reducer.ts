import type { Action } from '@kim/shared'

import type { State } from './state.js'
import type { Effect } from './effect.js'

type Maybe<T> = { readonly just: T } | { readonly nothing: null }

export type Reducer<State, Action, Effect> = (
  state: State,
  action: Action,
) => {
  readonly value: Maybe<State>
  readonly effects: readonly Effect[]
}

export const reduceAction: Reducer<State, Action, Effect> = (
  state: State,
  action: Action,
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
  }
}
