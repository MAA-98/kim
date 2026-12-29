import { useState } from 'react'

import './App.css'
import { ChatWindow } from './ChatWindow'
import { CommandPalette } from './CommandPalette'
import { createCommands } from './command-registry'

function App() {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const commands = createCommands({
    sendAction: async (action) => {
      if (!window.kim) {
        throw new Error('The Kim window bridge is not available.')
      }

      const response = await window.kim.sendAction(action)

      if (action.type === 'create-new-session') {
        const created = response.effects.find(
          (effect) => effect.type === 'session-created',
        )

        if (!created) {
          throw new Error('The server did not return a created session.')
        }

        setSessionId(created.sessionId)
      }

      return response
    },
    getWorkingDirectory: () => {
      if (!window.kim) {
        throw new Error('The Kim window bridge is not available.')
      }

      return window.kim.chooseDirectory()
    },
  })

  return (
    <div className="app-layout">
      <main className="app-chat">
        {sessionId ? (
          <ChatWindow key={sessionId} sessionId={sessionId} />
        ) : (
          <p>Create a session to start chatting.</p>
        )}
      </main>

      <aside className="app-panel" aria-label="Commands">
        <CommandPalette
          commands={commands}
          onCommand={async (command) => {
            setError(null)

            try {
              await command.run()
            } catch (error: unknown) {
              setError(
                error instanceof Error
                  ? error.message
                  : 'Could not run command',
              )
            }
          }}
        />

        {error && (
          <p className="app-error" role="alert">
            {error}
          </p>
        )}
      </aside>
    </div>
  )
}

export default App
