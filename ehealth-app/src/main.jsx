import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import EHealthApp from './EHealthApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <EHealthApp />
  </StrictMode>,
)
