/**
 * Ícones do teste, na cor do texto (Hugeicons). A ordem é a da animação de troca no card e na tela de espera: o apito,
 * o microfone (o áudio do treinador), a prancheta (a avaliação), a bola, o WhatsApp e o celular por último. Os nomes antigos das
 * chaves ficaram da base (prototype-fiap) para não mexer na lógica do painel: `weight` é a bola, o ícone parado, e `relieved` é o celular (era o rosto).
 */
import { HugeiconsIcon } from '@hugeicons/react'
import { FootballIcon, Mic01Icon, SmartPhone01Icon, TaskDone02Icon, WhatsappIcon, WhistleIcon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'

export const TEST_ICONS = {
  calendarTime: WhistleIcon,
  heartPlus: Mic01Icon,
  treadmill: TaskDone02Icon,
  weight: FootballIcon,
  whatsapp: WhatsappIcon,
  relieved: SmartPhone01Icon,
}
export type TestIconName = keyof typeof TEST_ICONS
export const CYCLE_ORDER: TestIconName[] = ['calendarTime', 'heartPlus', 'treadmill', 'weight', 'whatsapp', 'relieved']

export function TestIcon({ name, className }: { name: TestIconName; className?: string }) {
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center', className)}>
      <HugeiconsIcon icon={TEST_ICONS[name]} strokeWidth={1.8} className="size-full" />
    </span>
  )
}
