import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { DeviceModel } from '@/core/device'

/**
 * Moldura do aparelho no desktop (baseada no demo-hub/app-vendas, `dev-panel/DeviceFrame.tsx`). As duas são imagens,
 * por cima da tela, com o recorte da tela transparente:
 * - iPhone 18 Pro: imagem oficial do kit iOS da Apple. A tela fica no recorte de 402x874, raio 62. A Dynamic Island vem
 *   na imagem.
 * - Galaxy S25 (Onyx Black): render do mockup BRIX do Figma Community (variante Onyx Black), com a tela recortada. A
 *   imagem tem 995x2048 e é mostrada a 0,446 (tela de 923x1986 → 412x887 pontos, raio 42), a mesma largura do
 *   Android de antes, para ficar do tamanho do iPhone. A câmera em furo vem na
 *   imagem, no meio da barra de status.
 * A moldura cabe no espaço disponível (até o tamanho real) e o zoom aumenta por cima disso. É só visual: as telas
 * continuam com os mesmos pontos.
 */
type FrameSpec = {
  outerW: number
  outerH: number
  screenX: number
  screenY: number
  radius: number
  bodyRadius: number
  image: string
  /** Caixa da sombra, um pouco por dentro do corpo, para não aparecer uma faixa clara em volta. */
  shadowInset: string
}

const FRAMES: Record<string, FrameSpec> = {
  'iphone-18-pro': {
    outerW: 450,
    outerH: 920,
    screenX: 24,
    screenY: 23,
    radius: 62,
    bodyRadius: 76,
    image: `${import.meta.env.BASE_URL}devices/iphone-18-pro-black.webp`,
    shadowInset: '8.5px 9px',
  },
  // O corpo encosta nas bordas da imagem; os botões saem uns 4 pontos à direita.
  'galaxy-s25': {
    outerW: 444,
    outerH: 914,
    screenX: 14,
    screenY: 14,
    radius: 42,
    bodyRadius: 56,
    image: `${import.meta.env.BASE_URL}devices/galaxy-s25-onyx.webp`,
    shadowInset: '1px 5px 1px 1px',
  },
}

export const frameSpec = (device: DeviceModel): FrameSpec => FRAMES[device.id] ?? FRAMES['iphone-18-pro']

/** Arredonda para o par mais perto: com tamanho quebrado, o centro cai no meio de um pixel. */
const even = (n: number) => 2 * Math.round(n / 2)

export function DeviceFrame({
  device,
  zoom = 1,
  dark = false,
  onRoom,
  children,
}: {
  device: DeviceModel
  /** Zoom por cima do tamanho que cabe no canvas: 1 = como cabe, 1.25 = 25% maior... */
  zoom?: number
  /** Painel no modo escuro: a sombra fica mais forte para aparecer no fundo escuro. */
  dark?: boolean
  /** Quanto o aparelho caberia no canvas (1 = tamanho real cabe exato, 1.4 = sobra 40%): para o zoom automático. */
  onRoom?: (room: number) => void
  children: ReactNode
}) {
  const frame = frameSpec(device)
  const box = useRef<HTMLDivElement>(null)
  // Tamanho do canvas, medido antes de pintar e a cada mudança. O quanto o aparelho cabe sai dele e da moldura atual,
  // na própria renderização: na troca de aparelho, a escala já vem certa no primeiro quadro (antes ela começava em 1
  // e só se ajustava depois, e o aparelho piscava grande).
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = (w: number, h: number) => setSpace((s) => (s && s.w === w && s.h === h ? s : { w, h }))
    const cs = getComputedStyle(el)
    measure(
      el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
      el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
    )
    const ro = new ResizeObserver(([entry]) => measure(entry.contentRect.width, entry.contentRect.height))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const room = space ? Math.min(space.h / frame.outerH, space.w / frame.outerW) : 1
  useEffect(() => {
    if (space) onRoom?.(room)
  }, [space, room, onRoom])

  // Sem zoom (pedido do Rafael, 18/12): o aparelho sempre ocupa o espaço do canvas, para mais ou para menos, mas nunca
  // fica com menos de 640 px de altura (em janela baixa, o canvas rola). `zoom` continua só como multiplicador opcional.
  const MIN_H = 640
  const scale = Math.max(room, MIN_H / frame.outerH) * zoom

  return (
    // Com zoom maior que o canvas, ele rola; `m-auto` centraliza sem cortar o topo quando sobra espaço.
    // Respiro relativo à janela (pedido do Rafael, 18/12): 6% da altura em cima e embaixo, 32 px dos lados.
    <div ref={box} className="flex size-full overflow-auto px-8 py-[6vh]">
      <div className="m-auto shrink-0" style={{ width: even(frame.outerW * scale), height: even(frame.outerH * scale) }}>
        <div className="relative origin-top-left" style={{ width: frame.outerW, height: frame.outerH, transform: `scale(${scale})` }}>
          {/* Sombra do aparelho no canvas, um pouco por dentro do corpo. Mais forte no painel escuro, com um brilho claro
              bem leve para o corpo preto se separar do fundo. */}
          <div
            aria-hidden
            className={
              dark
                ? 'absolute shadow-[0_0_56px_4px_rgb(255_255_255/0.07),0_48px_96px_-16px_rgb(0_0_0/0.8),0_20px_40px_-8px_rgb(0_0_0/0.6)]'
                : 'absolute shadow-[0_48px_96px_-20px_rgb(0_0_0/0.45),0_20px_40px_-12px_rgb(0_0_0/0.25)]'
            }
            style={{ inset: frame.shadowInset, borderRadius: frame.bodyRadius }}
          />

          {/* Tela. O transform faz dela o bloco de referência do `position: fixed` (bottom sheet, toast). */}
          <div
            className="absolute overflow-hidden bg-background"
            style={{
              left: frame.screenX,
              top: frame.screenY,
              width: device.width,
              height: device.height,
              borderRadius: frame.radius,
              transform: 'translateZ(0)',
            }}
          >
            {children}
          </div>

          {/* As molduras de todos os aparelhos ficam montadas, só a do atual aparece: assim as imagens já estão
              carregadas e decodificadas, e a troca não mostra a tela sem moldura por um instante. */}
          {Object.entries(FRAMES).map(([id, f]) => (
            <img
              key={id}
              alt=""
              src={f.image}
              width={f.outerW}
              height={f.outerH}
              className={cn('pointer-events-none absolute top-0 left-0 z-[70] select-none', f !== frame && 'opacity-0')}
              draggable={false}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
