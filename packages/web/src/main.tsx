import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { createElectrobunSessionClient } from './infrastructure/electrobun-session-client'
import './index.css'
import App from './App.tsx'

const kimClient = createElectrobunSessionClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App kimClient={kimClient} />
  </StrictMode>,
)
