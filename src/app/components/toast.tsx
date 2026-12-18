import { toast } from 'sonner'
import { HugeiconsIcon } from '@hugeicons/react'
import { Alert02Icon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'

/**
 * Aviso do app (baseado no `components/toast.tsx` do demo-hub/app-vendas): uma pílula no alto da tela, logo abaixo da
 * barra de status, na largura do conteúdo (24 das bordas, como as telas), com o check e o texto e, se tiver, a ação
 * (ex.: Desfazer) na ponta. Na largura do texto; sucesso em verde (green-600) com o texto branco. O <Toaster /> fica no AppViewport.
 * Uso: `showToast('Reserva feita', { id: 'reserva', action: { label: 'Desfazer', onClick } })`.
 * `tone: 'warn'`: aviso amarelo, com o ícone de alerta no lugar do check (algo que não deu para fazer).
 */
export function showToast(
  text: string,
  {
    id,
    duration = 4000,
    action,
    tone,
  }: { id?: string; duration?: number; action?: { label: string; onClick: () => void }; tone?: 'warn' } = {},
) {
  return toast.custom(
    (t) => (
      <div
        role="status"
        className={cn(
          // Na largura do texto (hug content), centralizada (pedido do Rafael, 18/12). Sucesso em verde, alerta em amarelo.
          'mx-auto flex h-12 w-fit max-w-full items-center gap-2 rounded-full pr-2 pl-3 text-sm font-medium shadow-lg',
          tone === 'warn' ? 'bg-yellow-100 text-yellow-950 ring-1 ring-yellow-300 ring-inset' : 'bg-green-600 text-white',
        )}
        style={action ? undefined : { paddingRight: 20 }}
      >
        <HugeiconsIcon icon={tone === 'warn' ? Alert02Icon : CheckmarkCircle02Icon} strokeWidth={2} className={cn('size-6 shrink-0', tone === 'warn' && 'text-yellow-700')} />
        <span className="min-w-0 truncate">{text}</span>
        {action && (
          <button
            type="button"
            className="ml-2 h-8 shrink-0 rounded-full px-3 text-sm font-semibold text-white/80 active:bg-white/15"
            onClick={() => {
              action.onClick()
              toast.dismiss(t)
            }}
          >
            {action.label}
          </button>
        )}
      </div>
    ),
    { id, duration },
  )
}
