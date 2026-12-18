import { useSyncExternalStore } from 'react'

/**
 * O que o Play faz no celular, como uma pessoa: tocar com o dedo simulado, rolar arrastando e esperar a tela. Tudo pelo
 * DOM do app, sem o app saber: os eventos são os de um clique (pointer, mouse, click). Porte enxuto do
 * demo-hub/app-vendas (`src/dev-panel/autopilot/person.ts` e `control.ts`), sem pausar, parar nem velocidade.
 */

type Point = { x: number; y: number }

/** Dedo simulado: posição em pontos do app, visível, apertado, tempo da viagem até o ponto (ms) e contagem de toques. */
type FingerState = { x: number; y: number; visible: boolean; down: boolean; travel: number; taps: number }
let fingerState: FingerState = { x: 0, y: 0, visible: false, down: false, travel: 0, taps: 0 }
const listeners = new Set<() => void>()
export const finger = {
  get: () => fingerState,
  set(patch: Partial<FingerState>) {
    fingerState = { ...fingerState, ...patch }
    listeners.forEach((l) => l())
  },
}
export const useFinger = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => fingerState,
  )

/** Velocidade do Play: 0,75 = um pouco mais devagar que o padrão do app-vendas (tudo que é da "pessoa" estica). */
export const SPEED = 0.75
/** "Parar" do "Ver fazendo": a próxima espera do roteiro lança e o roteiro para onde estiver. */
let stopping = false
export const stopRun = () => {
  stopping = true
}
export const resetStop = () => {
  stopping = false
}
export const STOPPED = 'Parado.'
export const sleep = (ms: number) =>
  new Promise<void>((resolve, reject) =>
    window.setTimeout(() => (stopping ? reject(new Error(STOPPED)) : resolve()), ms / SPEED),
  )
/** Pausa de gente: ±15%. */
export const pause = (ms: number) => sleep(ms * (0.85 + Math.random() * 0.3))

/** Espera `get` devolver algo (ou o tempo acabar: null). */
export async function waitFor<T>(get: () => T | null | undefined | false, timeout = 3000): Promise<T | null> {
  const end = performance.now() + timeout
  for (;;) {
    const v = get()
    if (v) return v
    if (performance.now() > end) return null
    await sleep(50)
  }
}

/** A tela do celular. */
export const appRoot = () => document.querySelector<HTMLElement>('.app-root')

/** A tela aberta. Durante a transição existem duas; a última é a que está entrando. */
export function screenEl() {
  const all = document.querySelectorAll<HTMLElement>('.app-root [data-screen]')
  return all[all.length - 1] ?? null
}

/** A tela parou: uma tela só montada (a transição acabou) e um respiro. */
export async function settle() {
  await waitFor(() => document.querySelectorAll('.app-root [data-screen]').length === 1, 4000)
  await sleep(250)
}

/** px da página por ponto do app (zoom da moldura). */
function frameScale() {
  const root = appRoot()
  return root ? root.getBoundingClientRect().width / root.offsetWidth || 1 : 1
}

function toApp(p: Point): Point {
  const root = appRoot()
  if (!root) return p
  const r = root.getBoundingClientRect()
  const k = frameScale()
  return { x: (p.x - r.left) / k, y: (p.y - r.top) / k }
}

const center = (el: Element): Point => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

/**
 * O dedo fica à vista o Play inteiro (não some entre um toque e outro), para dar para ver o caminho que ele faz; só
 * some no fim (`hideFinger`).
 */
function keepFinger() {}
export function hideFinger() {
  finger.set({ visible: false, down: false })
}

/**
 * Leva o dedo até o ponto (da página). O dedo só existe no toque (pedido do Rafael, 18/12): surge um pouco abaixo e à
 * direita do alvo e desliza curto até ele (~250 ms, ease-out). Nada de dedo parado ou passeando entre uma ação e outra.
 */
async function moveFinger(p: Point) {
  const to = toApp(p)
  if (!finger.get().visible) {
    finger.set({ x: to.x + 34, y: to.y + 52, travel: 0 })
    await sleep(30)
    finger.set({ visible: true })
    await sleep(90)
  }
  finger.set({ ...to, travel: 250 })
  await sleep(250 * SPEED)
}

function fire(el: Element, type: string, p: Point) {
  const init: MouseEventInit = { bubbles: true, cancelable: true, composed: true, clientX: p.x, clientY: p.y, button: 0, buttons: type.endsWith('down') ? 1 : 0, view: window }
  el.dispatchEvent(
    type.startsWith('pointer') ? new PointerEvent(type, { ...init, pointerId: 1, pointerType: 'touch', isPrimary: true }) : new MouseEvent(type, init),
  )
}

/**
 * Área visível da tela: sem a barra de status e sem o que fica preso embaixo (a tab bar do WhatsApp ou, nas páginas,
 * o botão principal com o degradê e a barra do navegador). Antes contava só 110 pontos embaixo, e o dedo rolava e
 * pousava por cima do "Enviar para a coordenação".
 */
function visibleArea() {
  const r = appRoot()!.getBoundingClientRect()
  const k = frameScale()
  const bars = [...document.querySelectorAll<HTMLElement>('.app-root [data-screen] [data-bottom-bar]')].filter((el) => el.offsetHeight > 0)
  const barTop = bars.length ? Math.min(...bars.map((el) => el.getBoundingClientRect().top)) : Infinity
  return { top: r.top + 60 * k, bottom: Math.min(r.bottom - 110 * k, barTop - 12 * k), k }
}

function scrollParent(el: Element): HTMLElement | null {
  let node = el.parentElement
  const root = appRoot()
  while (node && node !== root) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node
    node = node.parentElement
  }
  return null
}

/** Rola arrastando com o dedo até o elemento ficar à vista. */
export async function reveal(el: Element | null) {
  if (!el) return
  // Linha que rola de lado (ex.: os dias da Buscar): traz o elemento para dentro dela antes.
  const row = el.closest<HTMLElement>('.overflow-x-auto')
  if (row) {
    const rr = row.getBoundingClientRect()
    const er = el.getBoundingClientRect()
    if (er.left < rr.left || er.right > rr.right) {
      row.scrollBy({ left: er.right > rr.right ? er.right - rr.right + 24 : er.left - rr.left - 24, behavior: 'smooth' })
      await sleep(400)
    }
  }
  const { top, bottom, k } = visibleArea()
  const r = el.getBoundingClientRect()
  if (r.top >= top && r.bottom <= bottom) return
  const scroller = scrollParent(el)
  if (!scroller) return
  // Rolagem suave do próprio app (sem arrastar com o dedo): o alvo vai para o meio da área livre.
  const middle = (top + bottom) / 2
  let delta = (r.top + r.height / 2 - middle) / k
  const max = scroller.scrollHeight - scroller.clientHeight
  delta = Math.max(-scroller.scrollTop, Math.min(delta, max - scroller.scrollTop))
  if (Math.abs(delta) < 1) return
  hideFinger()
  await smoothScroll(scroller, delta)
  await sleep(180)
}

/** Rola `delta` pontos em 420 a 700 ms, com aceleração e freio (easeInOutCubic). */
async function smoothScroll(scroller: HTMLElement, delta: number) {
  const from = scroller.scrollTop
  const ms = Math.min(Math.max(Math.abs(delta) * 0.9, 420), 700)
  const start = performance.now()
  await new Promise<void>((done) => {
    const step = () => {
      const t = Math.min((performance.now() - start) / ms, 1)
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      scroller.scrollTop = from + delta * e
      if (t < 1) requestAnimationFrame(step)
      else done()
    }
    requestAnimationFrame(step)
  })
}

/** Toca no elemento: rola até ele, o dedo vai até o centro, aperta e solta. */
export async function tap(el: Element) {
  await reveal(el)
  const p = center(el)
  await moveFinger(p)
  finger.set({ down: true, taps: finger.get().taps + 1 })
  fire(el, 'pointerdown', p)
  fire(el, 'mousedown', p)
  await sleep(90)
  fire(el, 'pointerup', p)
  fire(el, 'mouseup', p)
  fire(el, 'click', p)
  finger.set({ down: false })
  await sleep(160)
  hideFinger()
  await sleep(120)
}

/** Segura o dedo no elemento por `ms` e solta (o microfone do WhatsApp: segurar grava, soltar envia). */
export async function hold(el: Element, ms: number) {
  await reveal(el)
  const p = center(el)
  await moveFinger(p)
  finger.set({ down: true, taps: finger.get().taps + 1 })
  fire(el, 'pointerdown', p)
  fire(el, 'mousedown', p)
  await sleep(ms)
  fire(el, 'pointerup', p)
  fire(el, 'mouseup', p)
  finger.set({ down: false })
  keepFinger()
  await sleep(140)
}

/** Espera aparecer e segura. Não achou: lança, como o `tapEl`. */
export async function holdEl(get: () => Element | null, ms: number, what: string, timeout = 3000) {
  const el = await waitFor(get, timeout)
  if (!el) throw new Error(`Não encontrei ${what}.`)
  await hold(el, ms)
}

const isVisible = (el: Element) => {
  if (!(el instanceof HTMLElement)) return false
  const r = el.getBoundingClientRect()
  if (r.width === 0 || r.height === 0) return false
  const style = getComputedStyle(el)
  return style.visibility !== 'hidden' && style.opacity !== '0'
}
const isEnabled = (el: Element) => !(el as HTMLButtonElement).disabled && el.getAttribute('aria-disabled') !== 'true'
const norm = (s: string | null | undefined) =>
  (s ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

/** Camada de cima: folha aberta, senão a tela. */
export function topLayer(): Element | null {
  const root = appRoot()
  if (!root) return null
  const sheets = [...root.querySelectorAll('[data-slot="drawer-content"]')].filter(isVisible)
  return sheets[sheets.length - 1] ?? screenEl() ?? root
}

const CLICKABLE = 'button, a[href], [role="button"], [role="tab"]'

/** Elemento tocável pelo texto exato (sem acento e sem caixa), na `scope` (padrão: a camada de cima). */
export function findText(text: string, scope: Element | null = topLayer()) {
  if (!scope) return null
  return [...scope.querySelectorAll(CLICKABLE)].find((el) => (norm(el.textContent) === norm(text) || norm(el.getAttribute('aria-label')) === norm(text)) && isVisible(el) && isEnabled(el)) ?? null
}

/**
 * O card da tela que tem todos os textos (ex.: "19:30" e "Yoga Flow"): um botão (card da Buscar) ou uma seção (card
 * da Agenda, com os botões dentro).
 */
export function findCard(texts: string[], selector = 'button, section') {
  const screen = screenEl()
  if (!screen) return null
  const all = [...screen.querySelectorAll(selector)].filter((el) => texts.every((t) => norm(el.textContent).includes(norm(t))) && isVisible(el))
  // O menor que contém tudo (não a seção da tela inteira).
  return all.sort((a, b) => a.textContent!.length - b.textContent!.length)[0] ?? null
}

/** Espera aparecer e toca. Não achou: lança, com o que faltou (o Play para sem tocar em lugar errado). */
export async function tapEl(get: () => Element | null, what: string, timeout = 3000) {
  const el = await waitFor(get, timeout)
  if (!el) throw new Error(`Não encontrei ${what}.`)
  await tap(el)
}
