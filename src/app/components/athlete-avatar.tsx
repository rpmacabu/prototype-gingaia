import { cn } from '@/lib/utils'
import type { Athlete } from '../data'

/** Avatar do atleta: a foto, redonda; sem foto, a inicial num círculo neutro. */
export function AthleteAvatar({ athlete, className }: { athlete: Athlete; className?: string }) {
  return athlete.photo ? (
    <img
      src={import.meta.env.BASE_URL + athlete.photo}
      alt=""
      className={cn('size-10 shrink-0 rounded-full bg-neutral-100 object-cover', className)}
      draggable={false}
    />
  ) : (
    <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-sm font-semibold text-neutral-600', className)} aria-hidden>
      {athlete.fullName.split(' ').map((w) => w[0]).slice(0, 2).join('')}
    </span>
  )
}

/**
 * Foto do cabeçalho da ficha e da avaliação, com o número da camisa numa camisa de futebol (SVG próprio) no canto
 * inferior esquerdo: preenchida na cor do clube, contorno branco, número em branco.
 */
export function AthletePhoto({ athlete }: { athlete: Athlete }) {
  return (
    <span className="relative shrink-0">
      <AthleteAvatar athlete={athlete} className="size-20 text-2xl" />
      {athlete.profile && (
        <span className="absolute -bottom-2 -left-2.5 flex h-9 w-10 items-center justify-center" aria-label={`Camisa ${athlete.profile.number}`}>
          <svg viewBox="0 0 32 28" className="absolute inset-0 size-full text-primary" aria-hidden>
            <path
              d="M11 2.5 4 5.5 1.5 12l5 2 1.2-2.6V26.5h16.6V11.4l1.2 2.6 5-2L28 5.5l-7-3c-.7 1.8-2.7 3-5 3s-4.3-1.2-5-3Z"
              fill="currentColor"
              stroke="white"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
          <span className="relative mt-1 text-[11px] leading-none font-semibold text-white tabular-nums">{athlete.profile.number}</span>
        </span>
      )}
    </span>
  )
}
