import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { showToast } from '../components/toast'
import { PageHeader, SectionTitle, WebScreen } from '../components/web'
import { COACH, TEAM, THEO_FAMILY, findAthlete } from '../data'
import { AthleteAvatar } from '../components/athlete-avatar'
import { store, useStore } from '../store'

/**
 * A avaliação do semestre do jeito que a família vê: linguagem de casa, sem conceito nem termos de comissão técnica,
 * com um jeito de falar com o treinador e o que o clube guarda.
 */
export function FamilyReviewScreen() {
  const s = useStore()
  useEffect(() => store.readFamily(), [])
  const ok = s.reviews['theo-a'] === 'liberada' && s.consent['theo-a']

  return (
    <WebScreen path="familia/theo">
      <PageHeader
        over={TEAM}
        title="Como foi o semestre do Theo"
        sub={`2º semestre de 2026 · treinador ${COACH}`}
        media={<AthleteAvatar athlete={findAthlete('theo-a')!} className="size-14 text-lg" />}
      />
      {!ok ? (
        <p className="text-[15px] text-muted-foreground">Esta avaliação ainda não foi liberada.</p>
      ) : (
        <>
          <section className="flex flex-col gap-2">
            <SectionTitle>O que ele evoluiu</SectionTitle>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] marker:text-neutral-400">
              {THEO_FAMILY.evolved.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-2">
            <SectionTitle>O que vamos trabalhar</SectionTitle>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] marker:text-neutral-400">
              {THEO_FAMILY.next.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-2 rounded-2xl bg-neutral-100 p-4">
            <SectionTitle>Em casa</SectionTitle>
            <p className="text-[15px]">{THEO_FAMILY.home}</p>
          </section>
          <Button size="lg" variant="outline" onClick={() => showToast(`Pedido enviado. O ${COACH} vai combinar um horário`, { id: 'conversa' })}>
            Quero conversar com o treinador
          </Button>
          <section className="flex flex-col gap-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Os dados do Theo</span>
            <p>
              O clube guarda só o texto das observações dos treinadores. Quem vê: o treinador, a coordenação e você. Para pedir uma
              cópia ou para apagar tudo, responda no WhatsApp do clube.
            </p>
          </section>
        </>
      )}
    </WebScreen>
  )
}
