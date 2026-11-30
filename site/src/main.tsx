import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app/fonts'
import './styles/global.scss'
import App from './App.tsx'

// every visit starts the ride from the beginning: the browser must not restore the last scroll position on reload
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
