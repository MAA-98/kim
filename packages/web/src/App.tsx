import './App.css'

import { ChatWindow } from './ChatWindow'

function App() {
  const kind = new URLSearchParams(window.location.search).get('window')

  if (kind === 'providers') {
    return (
      <main>
        <h1>Providers</h1>
        <p>Coming soon.</p>
      </main>
    )
  }

  return <ChatWindow />
}

export default App