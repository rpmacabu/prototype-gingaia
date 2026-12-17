import { StrictMode, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Simulator } from './shell/Simulator'
import { MobileShell } from './shell/MobileShell'
import './index.css'
import './system-ui.css'

/**
 * Celular ou desktop: tela estreita (até 640) abre a versão celular; o resto, o simulador com a moldura.
 * Para forçar, use ?modo=celular ou ?modo=desktop no endereço.
 */
const forced = new URLSearchParams(location.search).get('modo')
const NARROW = '(max-width: 640px)'
const useMobile = () =>
  useSyncExternalStore(
    (l) => {
      const mq = matchMedia(NARROW)
      mq.addEventListener('change', l)
      return () => mq.removeEventListener('change', l)
    },
    () => (forced === 'celular' ? true : forced === 'desktop' ? false : matchMedia(NARROW).matches),
  )

function Root() {
  return useMobile() ? <MobileShell /> : <Simulator />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* No GitHub Pages o app fica em /prototype-gingaia/ (BASE_URL); no dev, na raiz. */}
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <TooltipProvider>
        <Root />
      </TooltipProvider>
    </BrowserRouter>
  </StrictMode>,
)
