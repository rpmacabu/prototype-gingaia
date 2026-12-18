import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChevronLeft } from 'lucide-react'
import { Loading03Icon, Home01Icon, Logout01Icon, Menu01Icon, UserGroupIcon, Settings01Icon, UserCircleIcon, WhatsappIcon, Quiz03Icon } from '@hugeicons/core-free-icons'
import { useDevice } from '@/core/device'
import { cn } from '@/lib/utils'
import { StatusBar } from '../system/status-bar'
import { ClubCrest } from './club-crest'
import { useClub } from '../club'
import { AnyIcon, type AnyIconType } from './any-icon'
import { COACH_FULL, COACH_PHOTO, COORDINATOR, PARENT, SHADES, TEAM, PRODUCT_NAME, COACH_OTHER_TEAMS } from '../data'
import { currentPersona, store, useStore } from '../store'
import { showToast } from './toast'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'

/**
 * As páginas do Ginga abertas por link saem do WhatsApp e abrem no navegador do celular, como no aparelho de verdade:
 * Safari no iPhone e Chrome no Android, no tema claro. Na moldura do desktop o navegador é desenhado; no celular de
 * verdade, o protótipo já está dentro de um navegador e só a página aparece.
 */
const SAFARI = {
  glass: 'rgba(255,255,255,0.55)',
  line: 'rgba(0,0,0,0.08)',
  label: '#000000',
  off: '#B8B8BD',
}
const CHROME = {
  /** A pílula do endereço, branca sobre a cor da página (a barra pega a cor do topo da página, como o theme-color). */
  omnibox: '#FFFFFF',
  label: '#1F1F1F',
  secondary: '#5F6368',
}

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/**
 * Até onde as páginas abertas por link vão no histórico: o índice do histórico (`history.state.idx`, do React Router)
 * da primeira página aberta desde o último chat. Serve para o voltar do navegador (só depois da primeira página) e para
 * o "◀ WhatsApp" do iPhone, que volta direto à conversa.
 */
let webStart: number | null = null
/**
 * Que tela está em cada posição do histórico (`history.state.idx`), gravado a cada navegação pelo `AppViewport`. Serve
 * ao voltar (‹) do topo: se a tela anterior é uma página do site, volta para ela, como num app; se não (a pessoa chegou
 * direto pelo link do WhatsApp), sobe para a página-mãe.
 */
const pathAt = new Map<number, string>()
export const recordHistory = (path: string) => {
  pathAt.set(window.history.state?.idx ?? 0, path)
}
const CHAT = ['/', '/conversa', '/familia']
/** Posição da conversa no histórico, para o botão do WhatsApp voltar direto a ela. */
let chatIdx: number | null = null
/** O chat chama ao abrir: a próxima página aberta por link começa um histórico novo. */
export const leaveWeb = () => {
  webStart = null
  chatIdx = window.history.state?.idx ?? null
}

/** O botão de link do WhatsApp avisa que vai abrir o navegador: a página mostra o carregamento rápido antes. */
let opening = false
export const openFromApp = () => {
  opening = true
}

/** Carregamento do navegador logo que o link abre (só na ida do WhatsApp, não ao voltar de outra página). */
function useOpening() {
  const [loading, setLoading] = useState(() => {
    const was = opening
    opening = false
    return was
  })
  useEffect(() => {
    if (!loading) return
    const t = window.setTimeout(() => setLoading(false), 650)
    return () => window.clearTimeout(t)
  }, [loading])
  return loading
}

function useWebHistory() {
  const navigate = useNavigate()
  // Lido uma vez, quando a página abre (a página que está saindo, na animação, não muda o histórico novo).
  const [{ idx, start }] = useState(() => {
    const idx: number = window.history.state?.idx ?? 0
    if (webStart === null || idx < webStart) webStart = idx
    return { idx, start: webStart }
  })
  return {
    canGoBack: idx > start,
    back: () => navigate(-1),
    // Volta à conversa de onde o link saiu, pela posição dela no histórico, lida na hora do toque (contar páginas
    // errava depois de navegar pelo app, com voltar e troca de aba). Aberta direto (recarregada), abre a conversa do clube.
    toApp: () => {
      const now: number = window.history.state?.idx ?? 0
      if (chatIdx !== null && chatIdx < now) navigate(chatIdx - now)
      // Aberta direto (sem a conversa no histórico): a conversa de quem está com o celular (a da Paula, na família).
      else navigate(currentPersona(store.get()) === 'familia' ? '/familia' : '/conversa', { replace: true })
    },
  }
}

/** Mede a altura do que fica preso embaixo, para o fim da página poder rolar até acima dele. */
function useHeight() {
  const ref = useRef<HTMLDivElement>(null)
  const [h, setH] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, h] as const
}

/** Cores do clube como variáveis CSS (escala brand-*, primária e anel de foco), para a página e para o que abre em portal. */
function clubVars(club: ReturnType<typeof useClub>) {
  return {
    ...Object.fromEntries(SHADES.map((k) => [`--brand-${k}`, club.palette[k]])),
    ['--primary' as string]: club.color,
    ['--ring' as string]: club.palette['500'],
    ['--primary-foreground' as string]: '#FFFFFF',
  } as React.CSSProperties
}

/**
 * Página do Ginga aberta por link, no navegador do celular. `fromApp`: aberta por um link do WhatsApp (no iPhone, a
 * barra de status mostra "◀ WhatsApp" para voltar à conversa; no Android, o gesto de voltar da borda esquerda faz isso).
 * A página da coordenação, tela de partida dela, é aberta direto (`fromApp={false}`).
 * `footer`: a ação principal, presa embaixo, sobre um degradê do branco para o transparente (o conteúdo passa por trás).
 */
export function WebScreen({
  path,
  children,
  footer,
  fromApp = true,
  className,
}: {
  /** Caminho depois do clube, ex.: "sub-11" (o endereço fica ginga.app/<clube>/<caminho>). */
  path: string
  children: ReactNode
  footer?: ReactNode
  fromApp?: boolean
  className?: string
}) {
  const { platform, simulated } = useDevice()
  const web = useWebHistory()
  const [bottomRef, bottomH] = useHeight()
  const opening = useOpening()
  const club = useClub()
  const navigate = useNavigate()
  const location = useLocation()
  // Canais (decisão do Rafael, 18/12): o treinador usa um app instalado (sem barra de navegador nem endereço); a
  // coordenação usa o painel web e a família abre o site por link do WhatsApp (com a barra do navegador).
  // App só quando é o treinador: a coordenação também abre /avaliacao/:id, e ali é o painel web dela, sem tabbar.
  const app = currentPersona(useStore()) === 'treinador' && /^\/(hoje|turmas?|atleta|avaliac(ao|oes))(\/|$)/.test(location.pathname)
  // A tabbar só aparece nas raízes das abas (Hoje, Turmas e Avaliações), como num app de verdade: nas páginas abertas a
  // partir delas (turma, ficha, avaliação, listas filtradas), fica só o voltar do topo (pedido do Rafael, 18/12).
  const tabRoot = app && TABS.some((t) => t.path === location.pathname)
  const ios = simulated && platform === 'ios'
  const android = simulated && platform === 'android'
  // `overlay`: o conteúdo começa atrás da barra de status (iPhone sempre; Android quando é o app, sem o Chrome em cima).
  const overlay = ios || (android && app)
  const safari = ios && !app
  const chrome = android && !app
  // Abrindo pelo link do WhatsApp, a página fica um instante carregando (no app também: ele abre e carrega).
  const loading = opening
  const home = useHome()
  const parent = parentOf(location.pathname, home, location.search)
  const url = `ginga.app/${club.id}/${path}`
  const persona = currentPersona(useStore())
  const goBack = () => {
    // Site (coordenação e família): sempre pela estrutura, para o voltar nunca cair na tela de outro ator.
    if (!app) {
      if (parent) navigate(parent, { replace: true, state: { back: true } })
      return
    }
    const prev = pathAt.get((window.history.state?.idx ?? 0) - 1)
    if (prev !== undefined && !CHAT.includes(prev)) navigate(-1)
    else if (parent) navigate(parent, { replace: true, state: { back: true } })
  }
  const host = url.split('/')[0]

  return (
    // White label: a cor de ação do site é a do clube (botões, nota escolhida, barras).
    <div
      className="absolute inset-0 flex flex-col overflow-hidden bg-background"
      style={clubVars(club)}
    >
      {/* A cor do topo da página sobe até a barra de status (no iPhone, por trás dela; no Android, a barra e o Chrome). */}
      <StatusBar backTo={ios && fromApp ? { label: 'WhatsApp', onClick: web.toApp } : undefined} tint={club.palette['50']} />
      {chrome && <ChromeToolbar url={url} tint={club.palette['50']} line={club.palette['100']} />}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [will-change:scroll-position]" style={{ paddingTop: overlay || chrome ? 0 : 'env(safe-area-inset-top, 0px)' }}>
        <div
          className={cn('ginga-page relative isolate flex min-h-full shrink-0 flex-col gap-6 px-5 *:shrink-0', !overlay && 'pt-5', className)}
          style={{ paddingBottom: bottomH + 24, paddingTop: overlay ? 'calc(var(--safe-top) + 20px)' : undefined }}
        >
          {/* Um toque da cor do clube no alto da página, sumindo no branco. No iPhone começa atrás da barra de status. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 bg-linear-to-b from-brand-50 from-30% to-transparent"
            style={{ height: overlay ? 'calc(var(--safe-top) + 14rem)' : '14rem' }}
          />
          {/* App do treinador (pedido do Rafael, 18/12): sem escudo nem menu no topo. Nas páginas internas, só o voltar, à
              esquerda; nas abas (Hoje, Turmas, Avaliações), nenhuma linha: o título da página fica no alto, à esquerda
              (na Hoje, o escudo e o nome do clube ficam ao lado do "Olá, Marcos"). */}
          {app ? (
            parent && (
              <div className="-mb-2 flex items-center">
                <button type="button" aria-label="Voltar" onClick={goBack} className={ROUND}>
                  <ChevronLeft strokeWidth={1.75} className="size-5" />
                </button>
              </div>
            )
          ) : (
            // Site (coordenação e família), numa linha só: voltar (sobe para a página-mãe na estrutura do site, não pelo
            // histórico), o escudo do clube no meio e o menu, que abre a folha com as outras áreas. Na raiz, sem voltar.
            <div className="-mb-2 grid grid-cols-[40px_1fr_40px] items-center">
              {parent ? (
                <button type="button" aria-label="Voltar" onClick={goBack} className={ROUND}>
                  <ChevronLeft strokeWidth={1.75} className="size-5" />
                </button>
              ) : persona === 'familia' ? (
                // Família: a devolutiva abre pelo link do WhatsApp dela; o voltar leva de volta à conversa da Paula.
                <button type="button" aria-label="Voltar ao WhatsApp" onClick={web.toApp} className={ROUND}>
                  <ChevronLeft strokeWidth={1.75} className="size-5" />
                </button>
              ) : (
                <span />
              )}
              {/* O escudo leva ao início do site: a home fica sempre a um toque, mesmo entrando por outro link. Na própria
                  página inicial e na devolutiva da família, só o escudo. */}
              {home && location.pathname !== home ? (
                <button type="button" aria-label="Início" onClick={() => navigate(home)} className="flex flex-col items-center gap-1 rounded-xl active:opacity-70">
                  <ClubCrest size={34} />
                  <span className="text-xs font-medium text-brand-800">{club.name}</span>
                </button>
              ) : (
                <span className="flex flex-col items-center gap-1">
                  <ClubCrest size={34} />
                  <span className="text-xs font-medium text-brand-800">{club.name}</span>
                </span>
              )}
              {/* Família: sem menu (ela só tem a devolutiva). Coordenação: o menu do Renato. */}
              {persona === 'familia' ? <span /> : <SiteMenu />}
            </div>
          )}
          {children}
        </div>
      </div>
      {/* Embaixo: a ação da página, sobre o degradê, e, no iPhone, a barra do Safari. O conteúdo rola por trás. O desfoque
          fica só nos elementos do Safari (voltar, endereço e "..."), como vidro; sem ação na página, não há degradê. */}
      <div
        ref={bottomRef}
        data-bottom-bar
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-3 px-5 transition-[padding-bottom] duration-200 *:pointer-events-auto',
          footer ? 'bg-linear-to-t from-background from-60% to-transparent pt-10' : 'pt-3',
          // App: a tabbar e o espaço embaixo dela (área segura e pílula da versão celular) ficam sobre fundo branco.
          tabRoot && !footer && 'bg-background pt-0',
        )}
        style={{ paddingBottom: `max(calc(var(--safe-bottom) + ${safari ? 2 : 12}px), calc(var(--kb, 0px) + 8px))` }}
      >
        {footer && <div className="ginga-page flex flex-col gap-2">{footer}</div>}
        {tabRoot && <AppTabBar />}
        {safari && <SafariBar host={host} canGoBack={web.canGoBack} onBack={web.back} />}
      </div>
      {android && <EdgeBack onBack={fromApp || web.canGoBack ? web.back : undefined} />}
      {/* Abrindo pelo link: a página em branco com a barra de progresso do navegador, por um instante. */}
      {loading && <PageLoading chrome={chrome} />}
    </div>
  )
}

/** Botão redondo do WhatsApp: volta à conversa, como um link wa.me num site (no app, na Hoje, à direita do cabeçalho). */
export function WhatsAppButton() {
  const web = useWebHistory()
  return (
    <button type="button" aria-label="Voltar ao WhatsApp" onClick={web.toApp} className={ROUND}>
      <HugeiconsIcon icon={WhatsappIcon} strokeWidth={1.8} className="size-5 text-neutral-700" />
    </button>
  )
}

/** Botão redondo do topo do site (voltar e menu). */
const ROUND = 'flex size-10 items-center justify-center rounded-full bg-white text-foreground shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.08)] active:bg-neutral-100'

/** Itens do menu do site: os reais primeiro (Início, Turmas, Avaliações), os fictícios depois. */
const MENU: { label: string; icon: AnyIconType }[] = [
  { label: 'Início', icon: Home01Icon },
  { label: 'Turmas', icon: UserGroupIcon },
  { label: 'Avaliações', icon: Quiz03Icon },
  { label: 'Minha conta', icon: UserCircleIcon },
  { label: 'Configurações', icon: Settings01Icon },
]

/**
 * Página inicial do site para quem está usando agora: o treinador, a Hoje; a coordenação, o painel. A família só tem a
 * devolutiva, sem início.
 */
function useHome(): string | null {
  const p = currentPersona(useStore())
  return p === 'treinador' ? '/hoje' : p === 'coordenacao' ? '/coordenacao' : null
}

/**
 * Página-mãe de cada página do site, para o voltar (‹) do topo: a estrutura do site, não o histórico do navegador.
 * Treinador: Hoje (raiz) > Turma (Elenco e Avaliações) e as listas filtradas > ficha (mãe: Elenco) e avaliação (mãe:
 * Avaliações). Coordenação: o painel (raiz) > a avaliação. Família: a devolutiva é a raiz. `null` = raiz, sem voltar.
 */
function parentOf(path: string, home: string | null, search = ''): string | null {
  if (home === null) return null
  if (path === home) return null
  if (home === '/coordenacao') return '/coordenacao'
  // App do treinador: Hoje, Turmas e Avaliações são as abas (raízes, sem voltar).
  if (path === '/turmas' || path === '/avaliacoes') return null
  if (path === '/turma') return search.includes('filtro=') ? '/hoje' : '/turmas'
  if (path.startsWith('/atleta/')) return '/turma'
  if (path.startsWith('/avaliacao/')) return '/avaliacoes'
  return home
}

/** Quem está usando o site agora, para o topo do menu. */
function useWho() {
  const s = useStore()
  const p = currentPersona(s)
  if (p === 'coordenacao') return { name: COORDINATOR, role: 'Coordenação da base', photo: undefined }
  if (p === 'familia') return { name: PARENT, role: 'Responsável pelo Theo', photo: undefined }
  // Todas as turmas do treinador, como na Hoje (Sub-11, Sub-12 e Sub-14).
  const teams = [TEAM, ...COACH_OTHER_TEAMS.map((t) => t.team)].sort((a, b) => parseInt(a.replace(/\D/g, '')) - parseInt(b.replace(/\D/g, '')))
  const list = teams.length > 1 ? `${teams.slice(0, -1).join(', ')} e ${teams.at(-1)}` : teams[0]
  return { name: COACH_FULL, role: `Treinador · ${list}`, photo: COACH_PHOTO }
}

/** Menu do site: o botão redondo e a folha que sobe de baixo, com quem está logado e as outras áreas (fictícias). */
/**
 * Tabbar do app do treinador (decisão do Rafael, 18/12): Início, Turmas, Avaliações e Conta (fictícia). A coordenação e a família, que são
 * web, não têm tabbar (a coordenação mantém o menu ☰).
 */
const TABS = [
  { label: 'Início', path: '/hoje', icon: Home01Icon, match: (p: string) => p === '/hoje' },
  // Ajuste óptico, a olho, para os quatro parecerem do mesmo tamanho e na mesma linha (pedido do Rafael, 18/12): as
  // pessoas são um desenho aberto, largo e baixo, e pareciam menores (26 px, 1 px mais baixo); a prancheta, um retângulo
  // cheio e alto, parecia maior (22 px). A casa fica com 24.
  { label: 'Turmas', path: '/turmas', icon: UserGroupIcon, size: 'size-[26px] translate-y-px', match: (p: string) => p === '/turmas' || p === '/turma' || p.startsWith('/atleta/') },
  { label: 'Avaliações', path: '/avaliacoes', icon: Quiz03Icon, size: 'size-[22px]', match: (p: string) => p === '/avaliacoes' || p.startsWith('/avaliacao/') },
]
function AppTabBar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return (
    <nav aria-label="Abas do app" className="ginga-page -mx-5 flex border-t bg-background/95 px-2 pt-1.5 backdrop-blur">
      {TABS.map((t) => {
        const on = t.match(pathname)
        return (
          <button
            key={t.path}
            type="button"
            aria-current={on ? 'page' : undefined}
            onClick={() => !on && navigate(t.path, { replace: true, state: { transition: 'none' } })}
            className={cn('flex flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-medium', on ? 'text-primary' : 'text-neutral-500')}
          >
            <span className="flex size-6 items-center justify-center">
              <HugeiconsIcon icon={t.icon} strokeWidth={on ? 2 : 1.8} className={cn('shrink-0', 'size' in t ? t.size : 'size-6')} />
            </span>
            {t.label}
          </button>
        )
      })}
      {/* Conta: a foto do treinador no lugar do ícone; a área não existe no protótipo e avisa (pedido do Rafael, 18/12). */}
      <button
        type="button"
        onClick={() => showToast('Esta área não está no protótipo', { id: 'menu', tone: 'warn' })}
        className="flex flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-medium text-neutral-500"
      >
        <img src={import.meta.env.BASE_URL + COACH_PHOTO} alt="" className="size-6 rounded-full object-cover" draggable={false} />
        Conta
      </button>
    </nav>
  )
}

function SiteMenu() {
  const [open, setOpen] = useState(false)
  const club = useClub()
  const who = useWho()
  const home = useHome()
  const persona = currentPersona(useStore())
  const navigate = useNavigate()
  const soon = () => {
    setOpen(false)
    showToast('Esta área não está no protótipo', { id: 'menu', tone: 'warn' })
  }
  // Arrastar a alça (ou o cabeçalho) para baixo leva a folha junto; soltou depois de 80 px, fecha. Antes disso, volta.
  const [dy, setDy] = useState<number | null>(null)
  const startY = useRef(0)
  const drag = {
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      startY.current = e.clientY
      setDy(0)
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (dy !== null) setDy(Math.max(0, e.clientY - startY.current))
    },
    onPointerUp: () => {
      if ((dy ?? 0) > 80) setOpen(false)
      setDy(null)
    },
    onPointerCancel: () => setDy(null),
  }
  return (
    <>
      <button type="button" aria-label="Menu" onClick={() => setOpen(true)} className={ROUND}>
        <HugeiconsIcon icon={Menu01Icon} strokeWidth={2} className="size-5" />
      </button>
      <Drawer open={open} onOpenChange={setOpen}>
        {/* Folha solta das bordas: afastada das laterais e acima da barra de gestos, com cantos que não encostam nos do aparelho. */}
        <DrawerContent
          className="rounded-[28px] [--drawer-inset:--spacing(3)]"
          style={{
            // A folha abre num portal, fora da página: repete as cores do clube (senão o nome do clube sai preto).
            ...clubVars(club),
            marginBottom: 'calc(var(--safe-bottom) + 4px)',
            ...(dy !== null && { transform: `translate3d(0, ${dy}px, 0)`, transition: 'none' }),
          }}
        >
          {/* Alça e cabeçalho: puxar para baixo fecha a folha, como nas folhas do iOS. */}
          <div {...drag} className="cursor-grab touch-none active:cursor-grabbing">
          <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-neutral-300" />
          <DrawerHeader className="flex-row items-center gap-3 pt-3 pb-5 text-left">
            {/* Foto com o escudo do clube como badge no canto de baixo, à esquerda (o mesmo canto da camisa na foto do atleta). */}
            <span className="relative shrink-0">
              {who.photo ? (
                <img src={import.meta.env.BASE_URL + who.photo} alt="" className="size-16 rounded-full object-cover" draggable={false} />
              ) : (
                <span className="flex size-16 items-center justify-center rounded-full bg-neutral-100 text-xl font-semibold text-neutral-600">
                  {who.name.slice(0, 1)}
                </span>
              )}
              {/* Escudo recortado, sem fundo: só um contorno branco (sombras brancas empilhadas) para separar da foto. */}
              <span className={cn("absolute -bottom-1.5 -left-1.5 flex [filter:drop-shadow(2px_0_0_white)_drop-shadow(-2px_0_0_white)_drop-shadow(0_2px_0_white)_drop-shadow(0_-2px_0_white)]")}>
                <ClubCrest size={26} />
              </span>
            </span>
            {/* Clube em cima (de quem é o site), depois quem está logado e o papel. */}
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-sm font-semibold text-primary">{club.name}</span>
              <DrawerTitle className="truncate text-xl leading-tight font-bold">{who.name}</DrawerTitle>
              <DrawerDescription className="truncate text-sm text-neutral-500">{who.role}</DrawerDescription>
            </span>
          </DrawerHeader>
          </div>
          <nav className="flex flex-col border-t px-2 pt-2 pb-2">
            {/* Coordenação: só o Painel (o início dela) e o Sair; nada do app do treinador. */}
            {(persona === 'coordenacao' ? [{ label: 'Painel', icon: Home01Icon as AnyIconType }] : MENU).map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => {
                  // Itens reais: Início (a página inicial de quem está usando), Turmas (treinador: a Sub-11, a única do
                  // protótipo; coordenação: o painel, que tem as turmas) e Avaliações (treinador: a lista com as pendentes
                  // primeiro; coordenação: o painel). A família só tem a devolutiva. O resto é fictício e avisa.
                  const coach = home === '/hoje'
                  const to =
                    m.label === 'Início' || m.label === 'Painel'
                      ? home
                      : m.label === 'Turmas'
                        ? coach ? '/turmas' : home
                        : m.label === 'Avaliações'
                          ? coach ? '/avaliacoes' : home
                          : null
                  if (!to) return soon()
                  setOpen(false)
                  navigate(to)
                }}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[16px] active:bg-neutral-100">
                <AnyIcon icon={m.icon} className="size-5 text-neutral-500" />
                {m.label}
              </button>
            ))}
            <button type="button" onClick={soon} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[16px] text-red-600 active:bg-red-50">
              <HugeiconsIcon icon={Logout01Icon} strokeWidth={1.8} className="size-5" />
              Sair
            </button>
          </nav>
          <MadeWithGinga className="pt-2 pb-4" />
        </DrawerContent>
      </Drawer>
    </>
  )
}

/** Página carregando: branco, a barra de progresso azul do navegador correndo no alto e um indicador discreto no meio. */
/** Carregando: a linha azul de progresso no topo e o indicador no meio (no app também, a pedido do Rafael). */
function PageLoading({ chrome }: { chrome: boolean }) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-40 flex items-center justify-center bg-background" style={{ top: chrome ? 'calc(var(--safe-top) + 61px)' : 0 }} aria-label="Carregando">
      <span
        className="absolute left-0 h-[3px] origin-left animate-[page-progress_650ms_ease-out_forwards]"
        style={{ top: chrome ? 0 : 'var(--safe-top)', width: '100%', backgroundColor: chrome ? '#1A73E8' : '#0A84FF' }}
      />
      <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-6 animate-spin text-neutral-400" />
    </div>
  )
}

/** Barra do Safari no iPhone (iOS 26 em diante, layout compacto): voltar, o endereço numa pílula e o "...". */
function SafariBar({ host, canGoBack, onBack }: { host: string; canGoBack: boolean; onBack: () => void }) {
  const glass = { backgroundColor: SAFARI.glass, boxShadow: `0 0 0 0.5px ${SAFARI.line}, 0 6px 20px rgba(0,0,0,0.08)` }
  return (
    <div className="-mx-2 flex items-center gap-2" style={{ fontFamily: 'var(--font-ios)' }}>
      <button
        type="button"
        aria-label="Voltar"
        onClick={canGoBack ? onBack : undefined}
        className="flex size-12 shrink-0 items-center justify-center rounded-full backdrop-blur-md backdrop-saturate-150 [transform:translateZ(0)]"
        style={{ ...glass, color: canGoBack ? SAFARI.label : SAFARI.off }}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
          <path d="M15 4.5 7.5 12l7.5 7.5" {...stroke} strokeWidth={2.2} />
        </svg>
      </button>
      <div className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-4 backdrop-blur-md backdrop-saturate-150 [transform:translateZ(0)]" style={{ ...glass, color: SAFARI.label }} aria-hidden>
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden>
          <rect x="4" y="5" width="16" height="14" rx="3" {...stroke} strokeWidth={1.7} />
          <path d="M8 10h8M8 14h5" {...stroke} strokeWidth={1.7} />
        </svg>
        <span className="truncate text-[17px]">{host}</span>
      </div>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full backdrop-blur-md backdrop-saturate-150 [transform:translateZ(0)]" style={{ ...glass, color: SAFARI.label }} aria-hidden>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
          <circle cx="6" cy="12" r="1.7" fill="currentColor" />
          <circle cx="12" cy="12" r="1.7" fill="currentColor" />
          <circle cx="18" cy="12" r="1.7" fill="currentColor" />
        </svg>
      </span>
    </div>
  )
}

/** Barra do Chrome no Android, em cima: início, o endereço na pílula, as abas e o menu. */
function ChromeToolbar({ url, tint, line }: { url: string; tint: string; line: string }) {
  return (
    <div
      className="z-10 flex shrink-0 items-center gap-1 px-2 pb-2"
      style={{ paddingTop: 'calc(var(--safe-top) + 4px)', backgroundColor: tint, borderBottom: `1px solid ${line}`, color: CHROME.secondary, fontFamily: 'var(--font-android)' }}
      aria-hidden
    >
      <span className="flex size-10 items-center justify-center">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path d="M4 11.2 12 4.5l8 6.7V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" {...stroke} strokeWidth={1.8} />
        </svg>
      </span>
      <div className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full px-4" style={{ backgroundColor: CHROME.omnibox }}>
        <svg viewBox="0 0 24 24" width="18" height="18" className="shrink-0">
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" {...stroke} strokeWidth={1.8} />
          <circle cx="15" cy="7" r="2" {...stroke} strokeWidth={1.8} />
          <circle cx="9" cy="17" r="2" {...stroke} strokeWidth={1.8} />
        </svg>
        <span className="truncate text-[16px]" style={{ color: CHROME.label }}>
          {url}
        </span>
      </div>
      <span className="flex size-10 items-center justify-center">
        <span className="flex size-[22px] items-center justify-center rounded-[5px] border-2 text-[11px] font-bold" style={{ borderColor: CHROME.secondary }}>
          1
        </span>
      </span>
      <span className="flex size-10 items-center justify-center">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <circle cx="12" cy="5.5" r="1.8" fill="currentColor" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
          <circle cx="12" cy="18.5" r="1.8" fill="currentColor" />
        </svg>
      </span>
    </div>
  )
}

/**
 * Gesto de voltar do Android: arrastar da borda esquerda para dentro. Aparece a seta num círculo, como no sistema;
 * soltou depois de 64 px, volta (para a página anterior ou, na primeira, para o WhatsApp).
 */
function EdgeBack({ onBack }: { onBack?: () => void }) {
  const [dx, setDx] = useState<number | null>(null)
  const start = useRef(0)
  if (!onBack) return null
  const ready = (dx ?? 0) > 64
  return (
    <>
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 z-30 w-4 touch-none"
        onPointerDown={(e) => {
          start.current = e.clientX
          setDx(0)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => dx !== null && setDx(Math.max(0, e.clientX - start.current))}
        onPointerUp={() => {
          if (ready) onBack()
          setDx(null)
        }}
        onPointerCancel={() => setDx(null)}
      />
      {dx !== null && dx > 4 && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-0 z-30 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#1F1F1F] text-white transition-opacity"
          style={{ transform: `translate(${Math.min(dx, 90) / 2 - 8}px, -50%)`, opacity: ready ? 1 : 0.6 }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path d="M15 5 8 12l7 7" {...stroke} strokeWidth={2.4} />
          </svg>
        </span>
      )}
    </>
  )
}

/**
 * Assinatura do produto, discreta (o site é do clube, white label): "Tecnologia Ginga IA" num badge cinza, sem logo e
 * sem a cor do clube. Só no rodapé do menu, não clicável.
 * O nome vem de PRODUCT_NAME (data.ts), provisório até janeiro.
 */
export function MadeWithGinga({ className }: { className?: string }) {
  return (
    <p className={cn('flex justify-center', className)}>
      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">Tecnologia {PRODUCT_NAME}</span>
    </p>
  )
}

/** Título de seção das páginas. */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="min-w-0 truncate font-heading text-[17px] font-semibold">{children}</h2>
      {aside && <span className="shrink-0 text-sm whitespace-nowrap text-muted-foreground">{aside}</span>}
    </div>
  )
}

/** Cabeçalho das páginas: linha de contexto pequena e o título. */
export function PageHeader({ over, title, sub, media, overBrand = false }: { over?: string; title: ReactNode; sub?: ReactNode; media?: ReactNode; overBrand?: boolean }) {
  // Com `media` (a foto do atleta), a foto fica à esquerda e as três linhas (contexto, título, apoio) numa coluna só,
  // alinhada à esquerda e centralizada na vertical com a foto.
  if (media)
    return (
      <header className="flex items-center gap-4">
        {media}
        <div className="flex min-w-0 flex-col gap-0.5">
          {/* Contexto (turma · posição) sem a cor do clube: o peso da fonte separa do nome. Na avaliação, o contexto
              ("Avaliação do 2º semestre") vai na cor do clube, como nas outras páginas (pedido do Rafael, 18/12). */}
          {over && <p className={cn('truncate text-sm', overBrand ? 'font-medium text-brand-800' : 'font-semibold text-neutral-700')}>{over}</p>}
          <h1 className="font-heading text-[26px] leading-tight font-bold tracking-tight text-balance">{title}</h1>
          {sub && <p className="truncate text-sm text-muted-foreground">{sub}</p>}
        </div>
      </header>
    )
  return (
    <header className="flex flex-col gap-1">
      {over && <p className="truncate text-sm font-medium text-brand-800">{over}</p>}
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="font-heading text-[26px] leading-tight font-bold tracking-tight text-balance">{title}</h1>
        {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
      </div>
    </header>
  )
}
