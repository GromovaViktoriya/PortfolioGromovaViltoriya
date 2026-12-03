import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app/fonts'
import './styles/global.scss'
import App from './App.tsx'
import { hideBootLoaderWhenLoaded } from './app/bootLoader'
import { warmFonts } from './app/fonts'
import { whenPageReady } from './shared/lib/pageReady'

// every visit starts the ride from the beginning: the browser must not restore the last scroll position on reload
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)
// leaving (reload, back/forward cache): park at the start, so nothing is restored mid-ride
window.addEventListener('pagehide', () => window.scrollTo(0, 0))
window.addEventListener('pageshow', (e) => { if (e.persisted) window.scrollTo(0, 0) })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// the loader leaves once the first screen's art is in (two frames: the ride lays its world out after the first render)
requestAnimationFrame(() => requestAnimationFrame(hideBootLoaderWhenLoaded))
// then every font face, so a dialog's text never swaps fonts as it opens
whenPageReady(warmFonts)
