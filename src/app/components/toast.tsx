import { toast } from 'sonner'
import { HugeiconsIcon } from '@hugeicons/react'
import { CheckmarkCircle02Icon } from '@hugeicons/core-free-icons'

/**
 * Aviso do app (baseado no `components/toast.tsx` do demo-hub/app-vendas): uma pílula no alto da tela, logo abaixo da
 * barra de status, na largura do conteúdo (24 das bordas, como as telas), com o check e o texto e, se tiver, a ação
 * (ex.: Desfazer) na ponta. Por enquanto sem cor: pílula
 * escura neutra (a cor do texto do tema) com o texto claro. O <Toaster /> fica no AppViewport.
 * Uso: `showToast('Reserva feita', { id: 'reserva', action: { label: 'Desfazer', onClick } })`.
 */
export function showToast(
  text: string,
  { id, duration = 4000, action }: { id?: string; duration?: number; action?: { label: string; onClick: () => void } } = {},
) {
  return toast.custom(
    (t) => (
      <div
        role="status"
        className="flex h-12 w-full items-center gap-2 rounded-full bg-foreground pr-2 pl-3 text-sm font-medium text-background shadow-lg"
        style={action ? undefined : { paddingRight: 20 }}
      >
        <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-6 shrink-0" />
        <span className="flex-1 truncate">{text}</span>
        {action && (
          <button
            type="button"
            className="ml-2 h-8 shrink-0 rounded-full px-3 text-sm font-semibold text-background/75 active:bg-background/15"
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
