import { useState } from 'react'

import './App.css'
import { ChatWindow } from './ChatWindow'
import { CommandPalette } from './CommandPalette'
import { createCommands } from './command-registry'

function App() {
  const [error, setError] = useState<string | null>(null)
  
  const commands = createCommands({
    sendAction: (action) => {
      if (!window.kim) {
        throw new Error('The Kim window bridge is not available.')
      }

      return window.kim.sendAction(action)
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
        <ChatWindow />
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