import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { useDevice } from '@/core/device'
import { currentPersona, store } from '@/app/store'
import { leaveWeb } from '@/app/components/web'
import type { Persona } from '@/app/data'
import { findCard, findText, hideFinger, settle, sleep, tapEl, waitFor } from './autoplay/person'

/**
 * Tour do "Fazer um tour pelo app" (trilha do treinador): o app de verdade, em modo livre, com um holofote no elemento da vez
 * e um balão com uma frase. A pessoa avança no "Próximo", no ritmo dela; para trocar de tela, o dedo simulado do Auto
 * mode faz o toque, à vista. O tour só mostra: não grava áudio, não envia texto e não dá nota. "Explorar sozinho"
 * deixa a pessoa no modo livre, na Hoje (sem "Pular", pedido do Rafael em 18/12). O teste só volta pelo "Recomeçar".
 */

const q = (sel: string) => () => document.querySelector<HTMLElement>(`.app-root ${sel}`)
/** A mensagem do Ginga de 9/12 ("Guardei 4 registros"). */
const savedBubble = () =>
  [...document.querySelectorAll<HTMLElement>('.app-root [data-bubble="bot"]')].find((el) => el.textContent?.includes('Guardei 4 registros')) ?? null

/**
 * Rola só a área de rolagem do app (não a página nem a moldura) para o elemento ficar no meio da tela. O
 * `scrollIntoView` do navegador rolava também a página em volta do celular.
 */
function centerIn(el: HTMLElement, reduce: boolean | null) {
  let node = el.parentElement
  const root = document.querySelector('.app-root')
  while (node && node !== root) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      const r = el.getBoundingClientRect()
      const n = node.getBoundingClientRect()
      const k = n.height / node.clientHeight || 1
      const delta = (r.top + r.height / 2 - (n.top + n.height / 2)) / k
      node.scrollBy({ top: delta, behavior: reduce ? 'auto' : 'smooth' })
      return
    }
    node = node.parentElement
  }
}

type Step = {
  /** Quem está com o celular nesta parada (padrão: o treinador). */
  persona?: Persona
  text: string
  /** O que o dedo faz antes de mostrar a parada (trocar de tela). */
  /** `nav`: troca de página sem o dedo (para ir ao painel da coordenação ou ao WhatsApp da família). */
  go?: (nav: (path: string) => void) => Promise<void>
  target: () => HTMLElement | null
}

const STEPS: Step[] = [
  { text: 'Aqui é a conversa do clube com você, no WhatsApp.', target: q('[data-chat-row="home"]') },
  {
    text: 'Depois do treino, mande um áudio ou escreva aqui.',
    go: async () => {
      await tapEl(q('[data-chat-row="home"]'), 'a conversa do clube')
      await settle()
    },
    target: q('[data-tour="composer"]'),
  },
  { text: 'O Ginga separa por atleta, pergunta quando não entende e confirma antes de guardar.', target: savedBubble },
  {
    text: 'Suas turmas e o que está pendente em cada uma.',
    go: async () => {
      await tapEl(() => findText('Abrir o Ginga'), 'o Abrir o Ginga')
      await settle()
    },
    // Só o cabeçalho do card da turma (nome, pendências e contagem), não o card aberto inteiro.
    target: () => document.querySelector<HTMLElement>('.app-root [data-tour="turma-Sub-11"] > button'),
  },
  {
    text: 'Os atletas da turma. A bolinha amarela marca quem está há mais de 3 semanas sem registro.',
    go: async () => {
      await tapEl(() => findText('Ver turma'), 'o Ver turma')
      await settle()
    },
    target: () => findCard(['Heitor Barbosa'], 'button') as HTMLElement | null,
  },
  {
    text: 'Quem ainda falta avaliar no semestre.',
    go: async () => {
      // A tabbar só existe nas raízes das abas: do Elenco, volta a Turmas e então toca em Avaliações.
      await tapEl(() => document.querySelector('.app-root button[aria-label="Voltar"]'), 'o voltar')
      await settle()
      await tapEl(() => document.querySelector('.app-root nav[aria-label="Abas do app"] button:nth-child(3)'), 'a aba Avaliações')
      await settle()
    },
    target: q('[data-tour="avaliacoes-progresso"]'),
  },
  {
    text: 'O rascunho é feito por IA, a partir dos seus registros.',
    go: async () => {
      await tapEl(() => findCard(['Theo Almeida', 'Zagueiro'], 'button'), 'a avaliação do Theo Almeida')
      await settle()
    },
    target: q('[data-tour="rascunho"]'),
  },
  { text: 'Quem dá a nota de cada critério é você.', target: q('[data-criterion="passe"]') },
  {
    text: 'A coordenação revisa e libera para a família.',
    persona: 'coordenacao',
    go: async (nav) => {
      nav('/coordenacao')
      await settle()
    },
    target: q('[data-tour="coordenacao-prontas"]'),
  },
  {
    text: 'A família autoriza e recebe a avaliação.',
    persona: 'familia',
    go: async (nav) => {
      nav('/familia')
      await settle()
    },
    // O botão "Autorizo" da mensagem do clube, não a mensagem longa inteira.
    target: () => (findText('Autorizo') as HTMLElement | null) ?? q('[data-bubble="bot"]')(),
  },
]

/* Estado do tour, fora do React (a tela inicial liga, o overlay lê). */
let tour = { active: false, run: 0 }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
export function startTour() {
  store.tourChat()
  tour = { active: true, run: tour.run + 1 }
  emit()
}
export function endTour() {
  if (!tour.active) return
  tour = { ...tour, active: false }
  hideFinger()
  emit()
}
/** O tour está aberto (a versão celular esconde a dica dos dois dedos). */
export const useTourActive = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => tour.active,
  )
const useTour = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => tour,
  )

type Box = { x: number; y: number; w: number; h: number }

/** Overlay do tour, dentro do celular (acima do app, abaixo do dedo simulado). */
export function TourOverlay() {
  const { active, run } = useTour()
  return <AnimatePresence>{active && <TourRun key={run} />}</AnimatePresence>
}

function TourRun() {
  const { device } = useDevice()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const balloonRef = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const [busy, setBusy] = useState(true)
  const [box, setBox] = useState<Box | null>(null)
  const alive = useRef(true)
  const step = STEPS[i]
  // Fim do tour ("Explorar sozinho"): o modo livre começa na Hoje, a página inicial do treinador.
  const finish = () => {
    alive.current = false
    endTour()
    // Explorar sozinho volta ao treinador, na Hoje.
    store.setPersona('treinador')
    leaveWeb()
    navigate('/hoje', { state: { transition: 'none' } })
  }
  const last = i === STEPS.length - 1
  const safeTop = device ? device.safeTop : 0

  // Leva o app até a parada: o dedo faz o toque (se precisar), espera o elemento e rola até ele.
  const show = async (n: number) => {
    setBusy(true)
    setBox(null)
    try {
      // O ator da parada vale antes de trocar de tela: o menu, o início e o voltar da página são dele.
      const actor = STEPS[n].persona ?? 'treinador'
      // Troca de ator: histórico novo do navegador, para o voltar do Safari não levar ao mundo do ator anterior.
      if (currentPersona(store.get()) !== actor) leaveWeb()
      store.setPersona(actor)
      await STEPS[n].go?.((path) => navigate(path, { state: { transition: 'none' } }))
      const el = await waitFor(STEPS[n].target, 4000)
      if (!alive.current) return
      if (el) centerIn(el, reduce)
      await sleep(450)
    } catch {
      // Não achou o caminho: mostra a parada mesmo assim, sem holofote.
    }
    if (!alive.current) return
    hideFinger()
    setI(n)
    setBusy(false)
  }

  useEffect(() => {
    alive.current = true
    void show(0)
    return () => {
      alive.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // O holofote acompanha o elemento a cada quadro (rolagem, animação, zoom da moldura), recortado na área visível.
  useLayoutEffect(() => {
    if (busy) return
    let raf = 0
    const tick = () => {
      const host = ref.current
      const el = step.target()
      if (host && el) {
        const h = host.getBoundingClientRect()
        const k = h.width / host.offsetWidth || 1
        const r = el.getBoundingClientRect()
        const top = Math.max(r.top, h.top + (safeTop + 8) * k)
        const bottom = Math.min(r.bottom, h.bottom - 8 * k)
        // Nunca mais que 38% da tela: com um alvo alto, o holofote fica só na parte de cima dele e sobra lugar para o balão.
        const maxH = host.offsetHeight * 0.38
        const next = { x: (r.left - h.left) / k - 6, y: (top - h.top) / k - 6, w: r.width / k + 12, h: Math.min(Math.max(0, bottom - top) / k + 12, maxH) }
        setBox((b) => (b && Math.abs(b.x - next.x) < 0.5 && Math.abs(b.y - next.y) < 0.5 && Math.abs(b.w - next.w) < 0.5 && Math.abs(b.h - next.h) < 0.5 ? b : next))
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [busy, step, safeTop])

  const hostH = ref.current?.offsetHeight ?? 800
  // Balão embaixo do holofote ou em cima, do lado com mais espaço, e sempre inteiro dentro da tela (abaixo da barra de
  // status e acima da barra de gestos): o "Próximo" nunca fica escondido.
  const below = !box || hostH - (box.y + box.h) >= box.y
  const balloonH = balloonRef.current?.offsetHeight ?? 150
  const minTop = (device?.safeTop ?? 0) + 8
  const maxTop = hostH - (device?.safeBottom ?? 16) - balloonH - 12
  const wantTop = box ? (below ? box.y + box.h + 12 : box.y - 12 - balloonH) : maxTop
  const balloonStyle = { top: Math.max(minTop, Math.min(wantTop, maxTop)) }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-[62] overflow-hidden"
      role="dialog"
      aria-label="Fazer um tour pelo app"
    >
      {/* Escurece tudo menos o holofote (a sombra enorme do recorte). Segura os toques: o tour só mostra. */}
      <div className="absolute inset-0" onPointerDown={(e) => e.preventDefault()} />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute rounded-2xl"
        initial={false}
        animate={box && !busy ? { left: box.x, top: box.y, width: box.w, height: box.h, opacity: 1 } : { opacity: busy ? 0 : 1 }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 38 }}
        style={{ boxShadow: '0 0 0 9999px rgb(0 0 0 / 0.35)' }}
      />
      {busy && <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/15" />}


      <AnimatePresence mode="wait">
        {!busy && (
          <motion.div
            key={i}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: below ? -6 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-4 flex flex-col gap-3 rounded-2xl bg-white p-4 text-neutral-950 shadow-xl"
            ref={balloonRef}
            style={balloonStyle}
          >
            <p className="text-[16px] leading-snug">{step.text}</p>
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-500 tabular-nums">
                {i + 1} de {STEPS.length}
              </span>
              <Button className="rounded-full bg-neutral-950 px-5 text-white hover:bg-neutral-800" onClick={() => {
                  if (!last) return void show(i + 1)
                  finish()
                }}>
                {last ? 'Explorar sozinho' : 'Próximo'}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
