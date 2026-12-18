import { useId } from 'react'
import { useClub } from '../club'
import type { Club } from '../data'

const SHIELD = 'M12 1.5 3.5 4.6v6.2c0 5.3 3.6 9.9 8.5 11.7 4.9-1.8 8.5-6.4 8.5-11.7V4.6z'

/**
 * Escudo do clube (fictício), na cor dele e com o desenho dele: listras brancas (Serra Azul), faixa branca no meio
 * (Sol Nascente) ou faixa diagonal (Mata Verde), e a bola branca no centro. Sem `club`, o clube da vez.
 */
export function ClubCrest({ size = 24, club }: { size?: number; club?: Club }) {
  const current = useClub()
  const c = club ?? current
  const clip = useId()
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0" aria-hidden>
      <defs>
        <clipPath id={clip}>
          <path d={SHIELD} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="24" height="24" fill={c.color} />
        {c.crest === 'listras' && (
          <>
            <rect x="7.2" width="2.4" height="24" fill="#fff" />
            <rect x="14.4" width="2.4" height="24" fill="#fff" />
          </>
        )}
        {c.crest === 'faixa' && <rect y="9" width="24" height="5" fill="#fff" />}
        {/* Faixa diagonal com o eixo no centro da bola (x + y = 23,5), mesma largura do começo ao fim, recortada pelo escudo. */}
        {c.crest === 'diagonal' && <path d="M-2 23 23 -2h5L3 23z" fill="#fff" />}
      </g>
      <path d={SHIELD} fill="none" stroke={c.color} strokeWidth="1.2" />
      <circle cx="12" cy="11.5" r="4.2" fill="#fff" stroke={c.color} strokeWidth="1.2" />
      <path d="m12 9.6 1.5 1.1-.6 1.8h-1.8l-.6-1.8z" fill={c.color} />
    </svg>
  )
}
