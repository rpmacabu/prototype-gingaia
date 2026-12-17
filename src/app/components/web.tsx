import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { FootballIcon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { StatusBar } from '../system/status-bar'

/** Cores do navegador interno do WhatsApp no iPhone, no tema claro. */
const BROWSER = {
  bar: '#F6F6F6',
  line: 'rgba(60,60,67,0.18)',
  label: '#000000',
  secondary: '#8A8A8E',
  off: '#C4C4C7',
}

/** Ícones do navegador, desenhados no traço dos ícones do iOS. */
function BrowserGlyph({ name }: { name: 'info' | 'more' | 'back' | 'forward' | 'share' | 'reload' }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  switch (name) {
    case 'info':
      return (
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path d="M8 7.2v4.2" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="8" cy="4.8" r="1" fill="#fff" />
        </svg>
      )
    case 'more':
      return (
        <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden>
          <circle cx="14" cy="14" r="12" {...common} strokeWidth={1.7} />
          <circle cx="8.8" cy="14" r="1.6" fill="currentColor" />
          <circle cx="14" cy="14" r="1.6" fill="currentColor" />
          <circle cx="19.2" cy="14" r="1.6" fill="currentColor" />
        </svg>
      )
    case 'back':
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
          <path d="M15 4.5 7.5 12l7.5 7.5" {...common} />
        </svg>
      )
    case 'forward':
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
          <path d="M9 4.5 16.5 12 9 19.5" {...common} />
        </svg>
      )
    case 'share':
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
          <path d="M12 3v12M8 6.5 12 2.8l4 3.7" {...common} />
          <path d="M8.5 9.5H6.8A1.8 1.8 0 0 0 5 11.3v8a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8v-8a1.8 1.8 0 0 0-1.8-1.8h-1.7" {...common} />
        </svg>
      )
    case 'reload':
      return (
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
          <path d="M19.5 12.5a7.5 7.5 0 1 1-3-6" {...common} />
          <path d="M17.3 2.6l-.6 4.2-4.2-.4" {...common} />
        </svg>
      )
  }
}

/**
 * Página do Ginga aberta por link no navegador do próprio WhatsApp, como no iPhone (tema claro): em cima, "OK" para
 * voltar à conversa, o título da página e, embaixo dele, o endereço com o ícone de informação, e o "..." num círculo;
 * embaixo, a barra com voltar, avançar, compartilhar e recarregar. Mostra que não precisa instalar nada. `close`: o OK
 * volta para a tela anterior; sem ele (a página da coordenação, que é a tela de partida), o OK não aparece.
 */
export function WebScreen({
  url,
  title = 'Ginga IA',
  children,
  footer,
  close = true,
  className,
}: {
  url: string
  title?: string
  children: ReactNode
  footer?: ReactNode
  close?: boolean
  className?: string
}) {
  const navigate = useNavigate()
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-background">
      <StatusBar />
      <div
        className="z-10 grid shrink-0 grid-cols-[64px_1fr_64px] items-center px-2 pb-2"
        style={{ paddingTop: 'calc(var(--safe-top) + 4px)', backgroundColor: BROWSER.bar, borderBottom: `0.5px solid ${BROWSER.line}`, fontFamily: 'var(--font-ios)' }}
      >
        {close ? (
          <button type="button" aria-label="Fechar" onClick={() => navigate(-1)} className="h-10 justify-self-start px-2 text-[17px] active:opacity-40" style={{ color: BROWSER.label }}>
            OK
          </button>
        ) : (
          <span />
        )}
        <div className="flex min-w-0 flex-col items-center leading-tight">
          <span className="max-w-full truncate text-[15px] font-semibold" style={{ color: BROWSER.label }}>
            {title}
          </span>
          <span className="flex max-w-full items-center gap-1 text-[13px]" style={{ color: BROWSER.secondary }}>
            <span className="shrink-0">
              <BrowserGlyph name="info" />
            </span>
            <span className="truncate">{url}</span>
          </span>
        </div>
        <span className="justify-self-end px-1.5" style={{ color: BROWSER.label }} aria-hidden>
          <BrowserGlyph name="more" />
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <div className={cn('flex min-h-full shrink-0 flex-col gap-6 px-5 pt-5 pb-8 *:shrink-0', className)}>{children}</div>
      </div>
      {footer && <div className="flex shrink-0 flex-col gap-2 border-t bg-background px-5 py-3">{footer}</div>}
      {/* Barra de baixo do navegador. É a primeira página aberta pelo link, então voltar e avançar ficam apagados. */}
      <div
        className="grid shrink-0 grid-cols-4 place-items-center pt-2.5 transition-[padding-bottom] duration-200"
        style={{ backgroundColor: BROWSER.bar, borderTop: `0.5px solid ${BROWSER.line}`, paddingBottom: 'max(calc(var(--safe-bottom) + 2px), calc(var(--kb, 0px) + 8px))' }}
        aria-hidden
      >
        <span style={{ color: BROWSER.off }}>
          <BrowserGlyph name="back" />
        </span>
        <span style={{ color: BROWSER.off }}>
          <BrowserGlyph name="forward" />
        </span>
        <span style={{ color: BROWSER.label }}>
          <BrowserGlyph name="share" />
        </span>
        <span style={{ color: BROWSER.label }}>
          <BrowserGlyph name="reload" />
        </span>
      </div>
    </div>
  )
}

/** Título de seção das páginas. */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="font-heading text-base font-semibold">{children}</h2>
      {aside && <span className="text-sm text-muted-foreground">{aside}</span>}
    </div>
  )
}

/** Cabeçalho das páginas: linha de contexto pequena e o título. */
export function PageHeader({ over, title, sub }: { over: string; title: string; sub?: ReactNode }) {
  return (
    <header className="flex flex-col gap-1">
      {/* A marca do Ginga (bola amarela no verde) antes da linha de contexto. */}
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-highlight" aria-hidden>
          <HugeiconsIcon icon={FootballIcon} strokeWidth={2} className="size-3.5" />
        </span>
        {over}
      </p>
      <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
      {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
    </header>
  )
}
