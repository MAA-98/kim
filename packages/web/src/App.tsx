import { useState } from 'react'

import type { createElectrobunSessionClient } from './infrastructure/electrobun-session-client'
import './App.css'
import { ChatWindow } from './ChatWindow'
import { CommandPalette } from './CommandPalette'
import { createCommands } from './application/command-registry.ts'

function App({
  kimClient,
}: {
  kimClient: ReturnType<typeof createElectrobunSessionClient>
}) {
  const [error, setError] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  
  const commands = createCommands({
    getWorkingDirectory: kimClient.chooseDirectory,
    createSession: kimClient.createSession,
    onSessionCreated: setSessionId,
  })

  return (
    <div className="app-layout">
      <main className="app-chat">
        {sessionId ? (
          <ChatWindow
            key={sessionId}
            sessionId={sessionId}
            kimClient={kimClient}
          />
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
