import { useRef, useEffect, useState, type CSSProperties } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { useDevice } from '@/core/device'
import { AppPortalContext } from '@/core/portal'
import { Toaster } from '@/components/ui/sonner'
import { KeyboardProvider } from './system/keyboard'
import { HomeIndicator } from './system/status-bar'
import { TouchCursor } from './system/touch-cursor'
import { DragScroll } from './system/drag-scroll'
import { CoachChatScreen, FamilyChatScreen } from './screens/Chats'
import { AthleteScreen, TeamScreen } from './screens/Team'
import { ReviewScreen } from './screens/Review'
import { CoordinationScreen } from './screens/Coordination'
import { FamilyReviewScreen } from './screens/Family'

/** Telas de partida de cada perfil (conversa do treinador, painel da coordenação, conversa da família): trocar entre
 * elas não anima, como trocar de aba. */
const ROOT_PATHS = ['/', '/coordenacao', '/familia']

/**
 * Transições de página (copiadas do demo-hub/app-vendas): ir = a tela nova entra pela direita e a anterior recua um
 * terço; voltar = o contrário. Trocar de aba não anima (`transition: 'none'`), como no iOS.
 */
type PageTransition = { d: number; none: boolean }
const DURATION = 0.5
const SLIDE_EASE = [0.32, 0.72, 0, 1] as const
const PAGE = {
  enter: ({ d, none }: PageTransition) => (none ? { x: 0, zIndex: 2 } : { x: d > 0 ? '100%' : '-30%', zIndex: d > 0 ? 2 : 1 }),
  center: ({ none }: PageTransition) => ({ x: 0, transition: none ? { duration: 0 } : { duration: DURATION, ease: SLIDE_EASE } }),
  exit: ({ d, none }: PageTransition) =>
    none ? { x: 0, zIndex: 1, opacity: 0, transition: { duration: 0.01 } } : { x: d > 0 ? '-30%' : '100%', zIndex: d > 0 ? 1 : 2 },
}

/** Pilha das telas visitadas: abrir uma que já está na pilha é voltar; outra qualquer é ir. */
function useNavDirection(pathname: string, key: string) {
  const nav = useRef({ stack: [pathname], key, dir: 1 })
  const n = nav.current
  if (n.key !== key) {
    n.key = key
    const i = n.stack.lastIndexOf(pathname)
    if (i >= 0 && i < n.stack.length - 1) {
      n.dir = -1
      n.stack.length = i + 1
    } else if (i !== n.stack.length - 1) {
      n.dir = 1
      n.stack.push(pathname)
    }
  }
  return n.dir
}


/** O app: rotas, transições, tab bar, avisos e, no desktop, o teclado simulado. */
/** Chave da tela na transição de páginas: /turma e /turma/avaliacoes contam como uma só. */
const screenKey = (path: string) => (path.startsWith('/turma') ? '/turma' : path)

export function AppViewport() {
  const { device, simulated } = useDevice()
  const location = useLocation()
  const dir = useNavDirection(location.pathname, location.key)
  // Sem animação: troca de aba (quem navega pede `transition: 'none'`). Voltar (navigate(-1), voltar do navegador) volta
  // para uma entrada que pode ter sido aberta sem animação (ex.: a aba Buscar); aí o `state` dela não vale e a volta
  // anima ao contrário, como no app-vendas. Só não anima voltar de uma aba para outra.
  const navType = useNavigationType()
  const prevPath = useRef(location.pathname)
  const fromPath = prevPath.current
  useEffect(() => {
    prevPath.current = location.pathname
  }, [location.pathname])
  const asked = (location.state as { transition?: string } | null)?.transition === 'none'
  const none = navType === 'POP' ? ROOT_PATHS.includes(fromPath) && ROOT_PATHS.includes(location.pathname) : asked

  // O teclado simulado espera a tela quase chegar antes de subir.
  // No desktop, o bottom sheet abre aqui dentro (na tela do aparelho), com as variáveis da área segura.
  const [portal, setPortal] = useState<HTMLDivElement | null>(null)

  const [settled, setSettled] = useState(location.pathname)
  useEffect(() => {
    if (settled === location.pathname) return
    const t = window.setTimeout(() => setSettled(location.pathname), none ? 0 : DURATION * 400)
    return () => window.clearTimeout(t)
  }, [location.pathname, settled, none])

  const vars = {
    '--safe-top': simulated ? `${device!.safeTop}px` : 'env(safe-area-inset-top, 0px)',
    '--safe-bottom': simulated ? `${device!.safeBottom}px` : 'env(safe-area-inset-bottom, 0px)',
  } as CSSProperties

  const screens = (
    <div className="absolute inset-0">
      <div className="absolute inset-0 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout" custom={{ d: dir, none }}>
          {/* As duas abas da turma são a mesma tela: a mesma chave mantém a tela montada e a aba ativa desliza. */}
          <motion.div
            key={screenKey(location.pathname)}
            data-screen={location.pathname}
            className="absolute inset-0"
            custom={{ d: dir, none }}
            variants={PAGE}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'tween', ease: SLIDE_EASE, duration: DURATION }}
          >
            <Routes location={location}>
              <Route path="/" element={<CoachChatScreen />} />
              <Route path="/turma" element={<TeamScreen tab="atletas" />} />
              <Route path="/turma/avaliacoes" element={<TeamScreen tab="avaliacoes" />} />
              <Route path="/atleta/:id" element={<AthleteScreen />} />
              <Route path="/avaliacao/:id" element={<ReviewScreen />} />
              <Route path="/coordenacao" element={<CoordinationScreen />} />
              <Route path="/familia" element={<FamilyChatScreen />} />
              <Route path="/devolutiva/:id" element={<FamilyReviewScreen />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )

  return (
    <AppPortalContext.Provider value={simulated ? portal : null}>
    <div ref={setPortal} data-simulated={simulated || undefined} className="app-root absolute inset-0 overflow-clip bg-background text-foreground" style={vars}>
      {simulated ? (
        <KeyboardProvider paused={settled !== location.pathname} screen={location.pathname}>
          {screens}
        </KeyboardProvider>
      ) : (
        screens
      )}
      {/* Avisos no alto, logo abaixo da barra de status (components/toast.tsx), um por vez. */}
      <Toaster position="top-center" offset={{ top: 'var(--safe-top)' }} mobileOffset={{ top: 'var(--safe-top)' }} gap={8} visibleToasts={1} />
      <HomeIndicator />
      {simulated && <TouchCursor />}
      {simulated && <DragScroll root={portal} />}
    </div>
    </AppPortalContext.Provider>
  )
}
