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
export const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms / SPEED))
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
 * Leva o dedo até o ponto (da página), andando. No primeiro toque, ele aparece no meio da tela e de lá vai até o alvo,
 * em vez de surgir já em cima dele.
 */
async function moveFinger(p: Point) {
  const to = toApp(p)
  let f = finger.get()
  if (!f.visible) {
    const root = appRoot()
    const middle = root ? { x: root.offsetWidth / 2, y: root.offsetHeight / 2 } : to
    // Primeiro vai para o meio (ainda escondido) e só depois aparece, com um fade curto, para não "voar" do canto.
    finger.set({ ...middle, travel: 0 })
    await sleep(60)
    finger.set({ visible: true })
    await sleep(500)
    f = finger.get()
  }
  const base = Math.min(Math.max(Math.hypot(to.x - f.x, to.y - f.y) * 0.9, 220), 520)
  finger.set({ ...to, travel: base / SPEED })
  await sleep(base)
}

function fire(el: Element, type: string, p: Point) {
  const init: MouseEventInit = { bubbles: true, cancelable: true, composed: true, clientX: p.x, clientY: p.y, button: 0, buttons: type.endsWith('down') ? 1 : 0, view: window }
  el.dispatchEvent(
    type.startsWith('pointer') ? new PointerEvent(type, { ...init, pointerId: 1, pointerType: 'touch', isPrimary: true }) : new MouseEvent(type, init),
  )
}

/** Área visível da tela: sem a barra de status e sem a tab bar embaixo. */
function visibleArea() {
  const r = appRoot()!.getBoundingClientRect()
  const k = frameScale()
  return { top: r.top + 60 * k, bottom: r.bottom - 110 * k, k }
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
async function reveal(el: Element) {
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
  let delta = (r.bottom > bottom ? r.bottom - bottom + 16 * k : r.top - top - 16 * k) / k
  const max = scroller.scrollHeight - scroller.clientHeight
  delta = Math.max(-scroller.scrollTop, Math.min(delta, max - scroller.scrollTop))
  if (Math.abs(delta) < 1) return
  const sr = scroller.getBoundingClientRect()
  const span = Math.min(sr.height * 0.5, 360 * k) / k
  let left = delta
  while (Math.abs(left) > 1) {
    const chunk = Math.sign(left) * Math.min(Math.abs(left), span)
    await swipe(scroller, chunk)
    left -= chunk
  }
  await sleep(150)
}

/** Um arraste: o dedo desce, anda `delta` pontos (positivo = conteúdo sobe) e solta. */
async function swipe(scroller: HTMLElement, delta: number) {
  const k = frameScale()
  const sr = scroller.getBoundingClientRect()
  const x = sr.left + sr.width * 0.62
  const startY = delta > 0 ? sr.top + sr.height * 0.72 : sr.top + sr.height * 0.28
  await moveFinger({ x, y: startY })
  finger.set({ down: true })
  await sleep(80)
  const from = scroller.scrollTop
  const ms = Math.min(Math.max(Math.abs(delta) * 1.4, 280), 600) / SPEED
  const start = performance.now()
  finger.set({ ...toApp({ x, y: startY - delta * k }), travel: ms })
  await new Promise<void>((done) => {
    const step = () => {
      const t = Math.min((performance.now() - start) / ms, 1)
      scroller.scrollTop = from + delta * (1 - Math.pow(1 - t, 3))
      if (t < 1) window.setTimeout(step, 16)
      else done()
    }
    step()
  })
  finger.set({ down: false })
  keepFinger()
  await sleep(120)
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
  keepFinger()
  await sleep(140)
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
