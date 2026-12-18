import { useDevice } from '@/core/device'

export type BarTone = 'dark' | 'light'

/**
 * Barra de status simulada, desenhada por cima da tela na moldura do desktop (copiada do demo-hub/app-vendas).
 * No celular de verdade não aparece: quem desenha é o sistema.
 */
/**
 * `tint`: a cor do topo da página por trás da barra de status (no iPhone, o véu sobre o conteúdo que passa por baixo; no
 * Android, o fundo da barra), como o navegador faz com a cor da página. Sem ela, o fundo da tela.
 */
export function StatusBar({ tone = 'dark', backTo, tint }: { tone?: BarTone; backTo?: { label: string; onClick: () => void }; tint?: string }) {
  const { platform, device, simulated } = useDevice()
  if (!simulated || !device) return null
  const h = device.safeTop

  if (platform === 'ios') {
    return (
      <>
      <ProgressiveBlur height={h + IOS_BLUR_EXTRA} tint={tint} />
      {/* Kit iOS 27 da Apple (Status Bar - iPhone, 402x62): hora e ícones centrados nas laterais da ilha (95), com o
          meio da linha a 32,5 do topo; ícones com 8 entre eles. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-center px-2 pt-[3px]" style={{ height: h }}>
        <div className="flex flex-1 items-center justify-center">
          {backTo ? (
            // Aberto por outro app: no lugar da hora, "◀ WhatsApp", que volta para o app de onde o link saiu.
            <button
              type="button"
              onClick={backTo.onClick}
              className="pointer-events-auto flex items-center gap-0.5 text-[14px] leading-[22px] font-semibold active:opacity-50"
              style={{ fontFamily: 'var(--font-ios)', color: tone === 'light' ? 'var(--ios-label-inverse)' : 'var(--ios-bars-label)' }}
            >
              <svg viewBox="0 0 8 12" width="7" height="11" aria-hidden>
                <path d="M7 0.5 1 6l6 5.5z" fill="currentColor" />
              </svg>
              {backTo.label}
            </button>
          ) : (
            <span
              className="text-[17px] leading-[22px] font-semibold"
              style={{ fontFamily: 'var(--font-ios)', color: tone === 'light' ? 'var(--ios-label-inverse)' : 'var(--ios-bars-label)' }}
            >
              9:41
            </span>
          )}
        </div>
        {/* O espaço da Dynamic Island. */}
        <div className="w-[95px] shrink-0" />
        <div className="flex flex-1 items-center justify-center gap-2">
          <img alt="" src={`${import.meta.env.BASE_URL}status/ios27/cell-${tone}.svg`} className="h-[15px] w-[20.333px]" />
          <img alt="" src={`${import.meta.env.BASE_URL}status/ios27/wifi-${tone}.svg`} className="h-[14.333px] w-[19.333px]" />
          <img alt="" src={`${import.meta.env.BASE_URL}status/ios27/battery-${tone}.svg`} className="h-[13.667px] w-[29.333px]" />
        </div>
      </div>
      </>
    )
  }

  // Android: kit Material 3 (Status bar, 412x52): hora em Roboto Medium 14 a 24 da borda; à direita, Wi-Fi, sinal e
  // bateria (17, 17 e 8x15), a 24 da borda. A linha fica um pouco abaixo do meio da câmera, como no kit. A barra tem o
  // fundo da tela, para o conteúdo não passar por baixo dos ícones.
  const color = tone === 'light' ? 'var(--ios-label-inverse)' : 'var(--android-bars-label)'
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-center justify-between bg-background px-6 pt-2.5"
      style={{ height: h, color, backgroundColor: tint }}
    >
      <span className="text-[14px] leading-5 font-medium tracking-[0.1px]" style={{ fontFamily: 'var(--font-android)' }}>
        9:41
      </span>
      <span className="flex items-center">
        <svg width="17" height="17" viewBox="0 0 17 17" fill="currentColor" aria-hidden>
          <path d="M8.5 1.41667C5.1 1.41667 2.125 2.90417 0 5.24167L8.5 15.5833L17 5.24167C14.875 2.90417 11.9 1.41667 8.5 1.41667Z" />
        </svg>
        <svg width="17" height="17" viewBox="0 0 17 17" fill="currentColor" aria-hidden className="-ml-px">
          <path d="M15.5833 1.41667L1.41667 15.5833H15.5833V1.41667Z" />
        </svg>
        <svg width="8" height="15" viewBox="0 0 8 15" fill="currentColor" aria-hidden className="ml-[5px]">
          <path opacity="0.3" d="M5.5 0H2.5V1.5H1C0.447715 1.5 0 2.00368 0 2.625V13.875C0 14.4963 0.447715 15 1 15H7C7.55228 15 8 14.4963 8 13.875V2.625C8 2.00368 7.55228 1.5 7 1.5H5.5V0Z" />
          <path d="M0 8V13.95C0 14.5299 0.447715 15 1 15H7C7.55228 15 8 14.5299 8 13.95V8H0Z" />
        </svg>
      </span>
    </div>
  )
}

/** Quanto o desfoque do iOS desce além da barra de status: nada, ele fica contido nela. */
const IOS_BLUR_EXTRA = 0

/**
 * Desfoque progressivo do iOS atrás da barra de status: o conteúdo que rola por baixo fica mais desfocado e mais
 * apagado perto do topo e vai ficando nítido até sumir o efeito na borda de baixo da barra. Feito com camadas de
 * `backdrop-filter` de desfoque crescente, cada uma recortada por um degradê (`mask-image`), e um véu da cor do fundo
 * por cima, para o 9:41 e os ícones lerem bem.
 */
const BLUR_LAYERS = [
  { blur: 1, from: 50, to: 100 },
  { blur: 2, from: 35, to: 85 },
  { blur: 4, from: 20, to: 70 },
  { blur: 8, from: 0, to: 55 },
  { blur: 16, from: 0, to: 40 },
]

function ProgressiveBlur({ height, tint }: { height: number; tint?: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[49]" style={{ height }}>
      {BLUR_LAYERS.map((l) => {
        const mask = `linear-gradient(to bottom, black ${l.from}%, transparent ${l.to}%)`
        return (
          <div
            key={l.blur}
            className="absolute inset-0 [transform:translateZ(0)]"
            style={{ backdropFilter: `blur(${l.blur}px)`, WebkitBackdropFilter: `blur(${l.blur}px)`, maskImage: mask, WebkitMaskImage: mask }}
          />
        )
      })}
      <div
        className="absolute inset-0 bg-linear-to-b from-background/85 via-background/50 to-transparent"
        style={
          tint
            ? { backgroundImage: `linear-gradient(to bottom, color-mix(in srgb, ${tint} 85%, transparent), color-mix(in srgb, ${tint} 50%, transparent), transparent)` }
            : undefined
        }
      />
    </div>
  )
}

/** Indicador de gesto (iOS: home indicator; Android: barra de gestos). Só na moldura do desktop. */
export function HomeIndicator({ tone = 'dark' }: { tone?: BarTone }) {
  const { platform, simulated } = useDevice()
  if (!simulated) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-2 z-[55] flex justify-center">
      <div
        className={platform === 'ios' ? 'h-[5px] w-[144px] rounded-full' : 'h-1 w-[108px] rounded-full'}
        style={{ background: tone === 'light' ? 'var(--ios-label-inverse)' : 'var(--ios-bars-label)' }}
      />
    </div>
  )
}
