import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, FootballIcon, LockIcon, MoreVerticalIcon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { StatusBar } from '../system/status-bar'

/**
 * Página do Ginga aberta por link, no navegador do próprio WhatsApp (ou no do celular): barra com o endereço e o X para
 * voltar à conversa. Mostra que não precisa instalar nada. `close`: o X volta para a tela anterior; sem ele (a página
 * da coordenação, que é a tela de partida), o X não aparece.
 */
export function WebScreen({
  url,
  children,
  footer,
  close = true,
  className,
}: {
  url: string
  children: ReactNode
  footer?: ReactNode
  close?: boolean
  className?: string
}) {
  const navigate = useNavigate()
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-background">
      <StatusBar />
      <div className="z-10 flex shrink-0 items-center gap-1 border-b bg-muted px-2 pb-2" style={{ paddingTop: 'calc(var(--safe-top) + 6px)' }}>
        {close ? (
          <button type="button" aria-label="Fechar" onClick={() => navigate(-1)} className="flex size-10 items-center justify-center rounded-full active:bg-background">
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-5" />
          </button>
        ) : (
          <span className="w-3" />
        )}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 text-sm">
          <HugeiconsIcon icon={LockIcon} strokeWidth={2} className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate font-medium">{url}</span>
        </div>
        <span className="flex size-10 items-center justify-center text-muted-foreground" aria-hidden>
          <HugeiconsIcon icon={MoreVerticalIcon} strokeWidth={2} className="size-5" />
        </span>
      </div>
      <div
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain transition-[padding-bottom] duration-200"
        style={{ paddingBottom: footer ? 0 : 'max(var(--safe-bottom), var(--kb, 0px))' }}
      >
        <div className={cn('flex min-h-full shrink-0 flex-col gap-6 px-5 pt-5 pb-8 *:shrink-0', className)}>{children}</div>
      </div>
      {footer && (
        <div
          className="flex shrink-0 flex-col gap-2 border-t bg-background px-5 pt-3 transition-[padding-bottom] duration-200"
          style={{ paddingBottom: 'max(calc(var(--safe-bottom) + 8px), calc(var(--kb, 0px) + 8px))' }}
        >
          {footer}
        </div>
      )}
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
