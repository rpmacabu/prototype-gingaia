/**
 * Ícones do teste, na cor do texto (Hugeicons). A ordem é a da animação de troca no card e na tela de espera: o apito,
 * o microfone (o áudio do treinador), a prancheta (a avaliação), a bola e o rosto por último. Os nomes antigos das
 * chaves ficaram da base (prototype-fiap) para não mexer na lógica do painel: `weight` é a bola, o ícone parado.
 */
import { HugeiconsIcon } from '@hugeicons/react'
import { ClipboardCheckIcon, FootballIcon, Mic01Icon, SmileIcon, WhistleIcon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'

export const TEST_ICONS = {
  calendarTime: WhistleIcon,
  heartPlus: Mic01Icon,
  treadmill: ClipboardCheckIcon,
  weight: FootballIcon,
  relieved: SmileIcon,
}
export type TestIconName = keyof typeof TEST_ICONS
export const CYCLE_ORDER: TestIconName[] = ['calendarTime', 'heartPlus', 'treadmill', 'weight', 'relieved']

export function TestIcon({ name, className }: { name: TestIconName; className?: string }) {
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center', className)}>
      <HugeiconsIcon icon={TEST_ICONS[name]} strokeWidth={1.8} className="size-full" />
    </span>
  )
}
