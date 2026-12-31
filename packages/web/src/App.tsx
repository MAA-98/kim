import { useState } from 'react'

import './App.css'
import { ChatWindow } from './ChatWindow'
import { CommandPalette } from './CommandPalette'
import { createCommands } from './command-registry'

function App() {
  const [error, setError] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  
  const commands = createCommands({
    openWindow: () => {
      if (!window.kim) {
        throw new Error('The Kim window bridge is not available.')
      }

      return window.kim.openWindow()
    },
    getWorkingDirectory: () => {
      if (!window.kim) {
        throw new Error('The Kim window bridge is not available.')
      }

      return window.kim.chooseDirectory()
    },
    createSession: (body) => {
      if (!window.kim) {
        throw new Error('The Kim window bridge is not available.')
      }

      return window.kim.createSession(body)
    },
    onSessionCreated: setSessionId,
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
