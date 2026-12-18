import { useRef, useEffect, useState, type CSSProperties } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { recordHistory } from './components/web'
import { AnimatePresence, motion } from 'motion/react'
import { useDevice } from '@/core/device'
import { AppPortalContext } from '@/core/portal'
import { Toaster } from '@/components/ui/sonner'
import { KeyboardProvider } from './system/keyboard'
import { HomeIndicator } from './system/status-bar'
import { TouchCursor } from './system/touch-cursor'
import { DragScroll } from './system/drag-scroll'
import { CoachChatScreen, ConversationsScreen, FamilyChatScreen } from './screens/Chats'
import { AthleteScreen, ReviewsScreen, TeamScreen, TeamsScreen } from './screens/Team'
import { HomeScreen } from './screens/Home'
import { ReviewScreen } from './screens/Review'
import { CoordinationScreen } from './screens/Coordination'
import { FamilyReviewScreen } from './screens/Family'
import { useStore } from './store'

/** Telas de partida de cada perfil (conversas do treinador, painel da coordenação, conversa da família): trocar entre
 * elas não anima, como trocar de aba. */
const ROOT_PATHS = ['/', '/coordenacao', '/familia']

/**
 * Transições de página (copiadas do demo-hub/app-vendas): ir = a tela nova entra pela direita e a anterior recua um
 * terço; voltar = o contrário. Trocar de aba não anima (`transition: 'none'`), como no iOS.
 */
type PageTransition = { d: number; none: boolean; cover: boolean }
const DURATION = 0.5
const SLIDE_EASE = [0.32, 0.72, 0, 1] as const
/**
 * `cover` (troca de app): entre o WhatsApp e o navegador (abrir um link, voltar para a conversa), sem deslize, como
 * quando o celular troca de app: a tela que chega aparece por cima, crescendo um pouco (de 94%) e clareando; a que sai
 * fica parada embaixo até a outra cobrir. Dentro de cada app, o deslize de sempre.
 */
const APP_SWITCH = { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const }
const PAGE = {
  enter: ({ d, none, cover }: PageTransition) =>
    none ? { x: 0, zIndex: 2 } : cover ? { x: 0, scale: 0.94, opacity: 0, zIndex: 2 } : { x: d > 0 ? '100%' : '-30%', zIndex: d > 0 ? 2 : 1 },
  center: ({ none, cover }: PageTransition) => ({
    x: 0,
    scale: 1,
    opacity: 1,
    transition: none ? { duration: 0 } : cover ? APP_SWITCH : { duration: DURATION, ease: SLIDE_EASE },
  }),
  exit: ({ d, none, cover }: PageTransition) =>
    none
      ? { x: 0, zIndex: 1, opacity: 0, transition: { duration: 0.01 } }
      : cover
        ? // Fica parada embaixo (a opacidade quase igual só segura ela na tela até a outra terminar de aparecer).
          { x: 0, opacity: 0.999, zIndex: 1, transition: { duration: APP_SWITCH.duration } }
        : { x: d > 0 ? '-30%' : '100%', zIndex: d > 0 ? 1 : 2 },
}

/** Telas do WhatsApp (as outras são o site, no navegador). */
const CHAT_PATHS = ['/', '/conversa', '/familia']

/**
 * Ir ou voltar, pela posição no histórico do navegador (`history.state.idx`, do React Router): índice menor que o da
 * tela anterior é voltar; maior é ir; igual (troca de aba, `replace`) mantém. `state.back` força a de voltar (o
 * voltar da conversa quando ela não foi aberta pela lista). Antes era uma pilha das telas visitadas,
 * que errava quando a mesma tela voltava a ser aberta depois do "Recomeçar" ou da lista de conversas (animava ao
 * contrário).
 */
function useNavDirection(key: string, back?: boolean) {
  const nav = useRef({ key, idx: (window.history.state?.idx as number | undefined) ?? 0, dir: 1 })
  const n = nav.current
  if (n.key !== key) {
    n.key = key
    const idx: number = window.history.state?.idx ?? n.idx + 1
    if (back) n.dir = -1
    else if (idx !== n.idx) n.dir = idx < n.idx ? -1 : 1
    n.idx = idx
  }
  return n.dir
}


/** O app: rotas, transições, tab bar, avisos e, no desktop, o teclado simulado. */
/** Chave da tela na transição de páginas: as duas abas da turma (/turma e /turma/avaliacoes) contam como uma tela. */
const screenKey = (path: string) => path

/** `extraBottom`: espaço reservado embaixo (pontos), somado à área segura: a pílula de tarefas da versão celular. */
export function AppViewport({ extraBottom = 0 }: { extraBottom?: number } = {}) {
  const { device, simulated } = useDevice()
  const location = useLocation()
  const { epoch } = useStore()
  const dir = useNavDirection(location.key, (location.state as { back?: boolean } | null)?.back)
  // Sem animação: troca de aba (quem navega pede `transition: 'none'`). Voltar (navigate(-1), voltar do navegador) volta
  // para uma entrada que pode ter sido aberta sem animação (ex.: a aba Buscar); aí o `state` dela não vale e a volta
  // anima ao contrário, como no app-vendas. Só não anima voltar de uma aba para outra.
  const navType = useNavigationType()
  const prevPath = useRef(location.pathname)
  const fromPath = prevPath.current
  useEffect(() => {
    prevPath.current = location.pathname
  }, [location.pathname])
  // Grava que tela está em cada posição do histórico, para o voltar (‹) das páginas saber de onde a pessoa veio.
  useEffect(() => recordHistory(location.pathname), [location.key, location.pathname])
  const asked = (location.state as { transition?: string } | null)?.transition === 'none'
  const none = navType === 'POP' ? ROOT_PATHS.includes(fromPath) && ROOT_PATHS.includes(location.pathname) : asked
  const cover = CHAT_PATHS.includes(fromPath) !== CHAT_PATHS.includes(location.pathname)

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
    '--safe-bottom': simulated ? `${device!.safeBottom + extraBottom}px` : `calc(env(safe-area-inset-bottom, 0px) + ${extraBottom}px)`,
  } as CSSProperties

  const screens = (
    <div className="absolute inset-0">
      <div className="absolute inset-0 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout" custom={{ d: dir, none, cover }}>
          <motion.div
            key={`${screenKey(location.pathname)}#${epoch}`}
            data-screen={location.pathname}
            className="absolute inset-0"
            custom={{ d: dir, none, cover }}
            variants={PAGE}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'tween', ease: SLIDE_EASE, duration: DURATION }}
          >
            <Routes location={location}>
              <Route path="/" element={<ConversationsScreen />} />
              <Route path="/conversa" element={<CoachChatScreen />} />
              <Route path="/hoje" element={<HomeScreen />} />
              <Route path="/turmas" element={<TeamsScreen />} />
              <Route path="/turma" element={<TeamScreen />} />
              <Route path="/avaliacoes" element={<ReviewsScreen />} />
              {/* Endereço antigo da aba de avaliações da turma: agora é a aba Avaliações do app. */}
              <Route path="/turma/avaliacoes" element={<Navigate to="/avaliacoes" replace />} />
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
