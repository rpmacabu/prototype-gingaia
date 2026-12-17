import { useEffect } from 'react'

/** Quanto o mouse anda (em pontos do celular) antes de o toque virar arrasto. Abaixo disso, é um clique normal. */
const THRESHOLD = 6
/** Inércia ao soltar: quanto da velocidade sobra a cada quadro (60 fps). */
const FRICTION = 0.95
/** Onde o arrasto não começa: o teclado simulado, o bottom sheet (tem o arrastar para fechar dele) e controles. */
const NO_DRAG = '[data-key], [data-slot="drawer-popup"], input[type="range"], [role="slider"]'

/** A área rolável mais perto do ponto, no eixo do arrasto (vertical ou horizontal). */
function scrollerFor(start: Element, root: Element, vertical: boolean): HTMLElement | null {
  for (let el: Element | null = start; el && el !== root.parentElement; el = el.parentElement) {
    if (!(el instanceof HTMLElement)) continue
    const cs = getComputedStyle(el)
    const overflow = vertical ? cs.overflowY : cs.overflowX
    if (overflow !== 'auto' && overflow !== 'scroll') continue
    if (vertical ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1) return el
  }
  return null
}

/**
 * Clicar e arrastar rola, como o toque simulado do Chrome (Inspecionar > aparelho), só no simulador do desktop.
 * Até 6 pontos é clique; passou, vira arrasto: rola a área mais perto no eixo do movimento (listas e carrosséis),
 * sem selecionar texto, e o clique de soltar não chega no que estava embaixo. Ao soltar, segue com inércia.
 * A rodinha e o trackpad continuam iguais. O movimento é convertido pela escala da moldura (zoom).
 */
export function DragScroll({ root }: { root: HTMLElement | null }) {
  useEffect(() => {
    if (!root) return
    let start: { x: number; y: number; target: Element } | null = null
    let scroller: HTMLElement | null = null
    let vertical = true
    let last = { x: 0, y: 0, t: 0 }
    let velocity = 0
    let inertia = 0
    let suppressClick = false
    let snapped = ''

    const scale = () => root.getBoundingClientRect().width / root.offsetWidth || 1
    const stopInertia = () => {
      cancelAnimationFrame(inertia)
      inertia = 0
    }

    const onDown = (e: PointerEvent) => {
      stopInertia()
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      const target = e.target as Element
      if (target.closest(NO_DRAG)) return
      start = { x: e.clientX, y: e.clientY, target }
      scroller = null
      suppressClick = false
    }

    const onMove = (e: PointerEvent) => {
      if (!start) return
      const k = scale()
      const dx = (e.clientX - start.x) / k
      const dy = (e.clientY - start.y) / k
      if (!scroller) {
        if (Math.hypot(dx, dy) < THRESHOLD) return
        vertical = Math.abs(dy) >= Math.abs(dx)
        scroller = scrollerFor(start.target, root, vertical)
        if (!scroller) {
          start = null
          return
        }
        suppressClick = true
        // Carrossel com encaixe (scroll-snap): durante o arrasto o encaixe fica desligado, senão o navegador puxa de
        // volta para o card mais perto a cada movimento e o carrossel não anda. Ao terminar, volta e encaixa.
        snapped = scroller.style.scrollSnapType
        if (getComputedStyle(scroller).scrollSnapType !== 'none') scroller.style.scrollSnapType = 'none'
        root.style.userSelect = 'none'
        window.getSelection()?.removeAllRanges()
        last = { x: e.clientX, y: e.clientY, t: performance.now() }
        return
      }
      e.preventDefault()
      const now = performance.now()
      const d = (vertical ? e.clientY - last.y : e.clientX - last.x) / k
      if (vertical) scroller.scrollTop -= d
      else scroller.scrollLeft -= d
      const dt = Math.max(1, now - last.t)
      velocity = 0.8 * (d / dt) * 16 + 0.2 * velocity
      last = { x: e.clientX, y: e.clientY, t: now }
    }

    const onUp = () => {
      if (!start) return
      start = null
      root.style.userSelect = ''
      const el = scroller
      scroller = null
      if (!el) return
      const restoreSnap = () => {
        el.style.scrollSnapType = snapped
      }
      // Solto parado (mais de 100 ms sem mexer): sem inércia.
      if (performance.now() - last.t > 100) return restoreSnap()
      let v = velocity
      const step = () => {
        v *= FRICTION
        if (Math.abs(v) < 0.3) {
          stopInertia()
          return restoreSnap()
        }
        if (vertical) el.scrollTop -= v
        else el.scrollLeft -= v
        inertia = requestAnimationFrame(step)
      }
      inertia = requestAnimationFrame(step)
    }

    // O clique depois de um arrasto não chega no botão ou card que estava embaixo.
    const onClick = (e: MouseEvent) => {
      if (!suppressClick) return
      suppressClick = false
      e.preventDefault()
      e.stopPropagation()
    }
    // Sem arrastar imagem ou link do jeito do navegador.
    const onDragStart = (e: DragEvent) => e.preventDefault()
    const onWheel = () => stopInertia()

    root.addEventListener('pointerdown', onDown, true)
    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    root.addEventListener('click', onClick, true)
    root.addEventListener('dragstart', onDragStart)
    root.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      stopInertia()
      root.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      root.removeEventListener('click', onClick, true)
      root.removeEventListener('dragstart', onDragStart)
      root.removeEventListener('wheel', onWheel)
    }
  }, [root])
  return null
}
