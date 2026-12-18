import { HugeiconsIcon } from '@hugeicons/react'
import type { LucideIcon } from 'lucide-react'

type Hugeicon = Parameters<typeof HugeiconsIcon>[0]['icon']
export type AnyIconType = Hugeicon | LucideIcon

/**
 * Ícone de traço do Hugeicons ou do Lucide (o projeto usa os dois: Lucide nas setas e no editar, Hugeicons no resto),
 * com o mesmo jeito de passar tamanho e cor. Hugeicons são listas (arrays) de formas; Lucide são componentes.
 */
export function AnyIcon({ icon, className, strokeWidth = 1.8 }: { icon: AnyIconType; className?: string; strokeWidth?: number }) {
  if (Array.isArray(icon)) return <HugeiconsIcon icon={icon as Hugeicon} strokeWidth={strokeWidth} className={className} />
  const Lucide = icon as LucideIcon
  return <Lucide strokeWidth={strokeWidth === 1.8 ? 1.75 : strokeWidth} className={className} />
}
