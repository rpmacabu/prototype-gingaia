import { useEffect, useRef } from 'react'

/**
 * Cursor de toque do simulador (desktop): no lugar da seta do mouse, o "dedo", um círculo cinza translúcido com borda
 * branca, como o toque do Simulator do Xcode e do DevTools do Chrome (e o dedo simulado do demo-hub/app-vendas).
 * Tem 32 pontos da tela do celular, então cresce e diminui junto com o zoom da moldura. Apertando, fica um pouco
 * menor e mais escuro. Segue o mouse por `transform`, a cada quadro; sai do celular, some.
 */
export function TouchCursor() {
  const dot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = dot.current
    const root = el?.closest('.app-root') as HTMLElement | null
    if (!el || !root) return
    let x = 0
    let y = 0
    let frame = 0
    const paint = () => {
      frame = 0
      el.style.transform = `translate(${x}px, ${y}px)`
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      // Posição em pontos do celular: a moldura está escalada (zoom), então divide pela escala da tela.
      const r = root.getBoundingClientRect()
      const scale = r.width / root.offsetWidth || 1
      x = (e.clientX - r.left) / scale
      y = (e.clientY - r.top) / scale
      el.dataset.visible = ''
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const onLeave = () => delete el.dataset.visible
    const onDown = () => (el.dataset.pressed = '')
    const onUp = () => delete el.dataset.pressed
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerenter', onMove)
    root.addEventListener('pointerleave', onLeave)
    root.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    return () => {
      cancelAnimationFrame(frame)
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerenter', onMove)
      root.removeEventListener('pointerleave', onLeave)
      root.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <div ref={dot} aria-hidden data-touch-cursor className="group pointer-events-none absolute top-0 left-0 z-[100] opacity-0 data-visible:opacity-100">
      <div className="-mt-4 -ml-4 size-8 rounded-full border-2 border-white/90 bg-neutral-500/40 shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-[scale,background-color] duration-100 group-data-pressed:scale-85 group-data-pressed:bg-neutral-600/60" />
    </div>
  )
}
