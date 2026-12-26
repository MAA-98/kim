import { useState } from 'react'

import './App.css'
import { CommandPalette } from './CommandPalette'

function App() {
  const [error, setError] = useState<string | null>(null)
  
  return (
    <div className="app-layout">
      <CommandPalette
        onAction={(action) => {
          setError(null)

          if (!window.kim) {
            setError('The Kim window bridge is not available.')
            return
          }

          void window.kim.sendAction(action).catch((error: unknown) => {
            setError(
              error instanceof Error ? error.message : 'Could not send action',
            )
          })
        }}
      />

      {error && <p role="alert">{error}</p>}
    </div>
  )
}

export default App