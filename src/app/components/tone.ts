import type { ReviewStatus } from '../store'

/**
 * Cores de feedback das telas do site, das paletas red, green, yellow e blue do Tailwind, fora da cor do clube:
 * vermelho = erro de formulário (campo não preenchido ao tentar seguir; borda `red-400`, texto `red-600`, direto nas
 * telas); amarelo = falta uma ação do treinador (rascunho, poucos registros, sem registro há 3 semanas, família não
 * autorizou); verde = concluído (enviada, liberada, família autorizou); azul = esperando outra pessoa (a família);
 * neutro = sem ação. Nunca para julgar a nota do atleta (os botões de 1 a 5 ficam neutros).
 */
export const TONE = {
  warn: 'bg-yellow-50 text-yellow-700 ring-yellow-700',
  done: 'bg-green-50 text-green-700 ring-green-700',
  info: 'bg-blue-50 text-blue-700 ring-blue-700',
  neutral: 'bg-neutral-50 text-neutral-700 ring-neutral-700',
  danger: 'bg-red-50 text-red-700 ring-red-700',
} as const

/** Etiqueta de cada situação da avaliação. */
export const REVIEW_TONE: Record<ReviewStatus, string> = {
  rascunho: TONE.warn,
  aprovada: TONE.done,
  liberada: TONE.done,
  'aguardando-familia': TONE.info,
  'poucos-registros': TONE.danger,
}
