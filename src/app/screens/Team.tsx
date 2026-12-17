import { useNavigate, useParams } from 'react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { Alert02Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsIndicator, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { showToast } from '../components/toast'
import { PageHeader, SectionTitle, WebScreen } from '../components/web'
import {
  ATHLETES,
  CLUB,
  COACH,
  CRITERIA,
  FORGOTTEN_DAYS,
  SEMESTER_TRAININGS,
  TEAM,
  THEO_NOTES,
  criterionLabel,
  findAthlete,
} from '../data'
import { REVIEW_LABEL, lastDays, notesCount, useStore } from '../store'

const daysText = (d: number) => (d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`)


/**
 * Página da turma, aberta pelo link do WhatsApp: atletas (com quem está sem registro há mais tempo em cima) e as
 * avaliações do semestre. Só a ficha e a avaliação do Theo A. estão completas no protótipo.
 */
export function TeamScreen({ tab }: { tab: 'atletas' | 'avaliacoes' }) {
  const navigate = useNavigate()
  const s = useStore()
  const forgotten = ATHLETES.filter((x) => lastDays(s, x.id) > FORGOTTEN_DAYS).sort((x, y) => lastDays(s, y.id) - lastDays(s, x.id))
  const all = [...ATHLETES].sort((x, y) => x.name.localeCompare(y.name))
  const approved = ATHLETES.filter((x) => s.reviews[x.id] !== 'rascunho' && s.reviews[x.id] !== 'poucos-registros').length

  return (
    <WebScreen url={`ginga.app/serra-azul/${TEAM.toLowerCase()}`}>
      <PageHeader over={CLUB} title={TEAM} sub={`${ATHLETES.length} atletas · treinador ${COACH}`} />
      <Tabs value={tab} onValueChange={(v) => navigate(v === 'atletas' ? '/turma' : '/turma/avaliacoes', { replace: true, state: { transition: 'none' } })}>
        {/* A aba ativa desliza (TabsIndicator, com shadow-sm); as abas ficam sem fundo próprio, por cima dele. */}
        <TabsList className="relative w-full p-[3px]">
          <TabsIndicator />
          <TabsTrigger value="atletas" className="z-10 h-full data-active:bg-transparent">
            Atletas
          </TabsTrigger>
          <TabsTrigger value="avaliacoes" className="z-10 h-full data-active:bg-transparent">
            Avaliações
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === 'atletas' ? (
        <>
          {forgotten.length > 0 && (
            <section className="flex flex-col gap-3 rounded-2xl border p-4">
              <div className="flex items-center gap-2">
                <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} className="size-5" />
                <h2 className="font-heading text-base font-semibold">Sem registro há mais de 3 semanas</h2>
              </div>
              <ul className="flex flex-col gap-1">
                {forgotten.map((x) => (
                  <li key={x.id} className="flex justify-between text-sm">
                    <span className="font-medium">{x.name}</span>
                    <span className="text-muted-foreground">último {daysText(lastDays(s, x.id))}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-muted-foreground">Vale olhar para eles no próximo treino.</p>
            </section>
          )}
          <section className="flex flex-col gap-2">
            <SectionTitle aside="registros no semestre">Todos</SectionTitle>
            {/* Divisor entre os atletas só do nome até a seta (começa depois da inicial), como nas listas do iOS. */}
            <ul className="-mx-2 flex flex-col">
              {all.map((x) => (
                <li key={x.id} className="relative after:absolute after:right-2 after:bottom-0 after:left-14 after:h-px after:bg-border last:after:hidden">
                  <button
                    type="button"
                    onClick={() => navigate(`/atleta/${x.id}`)}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-muted"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
                      {x.name.slice(0, 1)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-medium">{x.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {x.position} · último {daysText(lastDays(s, x.id))}
                      </span>
                    </span>
                    <span className="text-sm tabular-nums text-muted-foreground">{notesCount(s, x.id)}</span>
                    <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <SectionTitle aside={`${approved} de ${ATHLETES.length} fechadas`}>Avaliações do semestre</SectionTitle>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(approved / ATHLETES.length) * 100}%` }} />
            </div>
            <p className="text-sm text-muted-foreground">Prazo da coordenação: sexta, 18/12. A família só recebe depois que a coordenação libera.</p>
          </div>
          <ul className="-mx-2 flex flex-col">
            {all.map((x) => {
              const st = s.reviews[x.id]
              return (
                <li key={x.id} className="relative after:absolute after:right-2 after:bottom-0 after:left-2 after:h-px after:bg-border last:after:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      x.id === 'theo-a'
                        ? navigate('/avaliacao/theo-a')
                        : showToast('No protótipo, só a avaliação do Theo A. está aberta', { id: 'so-theo' })
                    }
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-muted"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="font-medium">
                        {x.name} <span className="font-normal text-muted-foreground">· {x.position}</span>
                      </span>
                      <Badge variant={st === 'rascunho' ? 'default' : 'secondary'} className={cn(st === 'poucos-registros' && 'bg-transparent px-0 text-muted-foreground')}>
                        {REVIEW_LABEL[st]}
                      </Badge>
                    </span>
                    <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4 text-muted-foreground" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </WebScreen>
  )
}

/**
 * Ficha do atleta: os registros do semestre organizados pelos critérios do clube. Só texto (o áudio é apagado), sem
 * etiquetas como "evoluiu" tiradas de um treino só. Os registros de hoje (tarefa 1) entram no topo.
 */
export function AthleteScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const s = useStore()
  const x = findAthlete(id)
  if (!x) return null
  const today = s.newNotes.filter((n) => n.athlete === x.id).map((n) => ({ date: 'Hoje', criterion: n.criterion, text: n.text }))
  const notes = [...today, ...(x.id === 'theo-a' ? [...THEO_NOTES].reverse() : [])]
  const older = x.id === 'theo-a' ? 0 : x.notes

  return (
    <WebScreen url={`ginga.app/serra-azul/atleta/${x.id}`}>
      <PageHeader
        over={`${TEAM} · ${x.position}`}
        title={x.name}
        sub={`${notesCount(s, x.id)} registros em ${SEMESTER_TRAININGS} treinos · último ${daysText(lastDays(s, x.id))}`}
      />
      <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
        Só o texto do que o treinador disse. Os áudios são apagados assim que viram texto.
      </p>

      {CRITERIA.map((c) => {
        const list = notes.filter((n) => n.criterion === c.id)
        if (list.length === 0) return null
        return (
          <section key={c.id} className="flex flex-col gap-2">
            <SectionTitle aside={`${list.length}`}>{criterionLabel(c.id)}</SectionTitle>
            <ul className="flex flex-col gap-2 border-l-2 pl-3">
              {list.map((n, i) => (
                <li key={i} className="flex flex-col">
                  <span className="text-xs font-medium text-muted-foreground">{n.date}</span>
                  <span className="text-[15px]">{n.text}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      {older > 0 && (
        <p className="text-sm text-muted-foreground">
          {today.length > 0 ? 'E mais' : 'Este atleta tem'} {older} registros anteriores no semestre. No protótipo, só a ficha do Theo A. mostra
          tudo.
        </p>
      )}

      {x.id === 'theo-a' && (
        <Button size="lg" variant="outline" className="mt-auto" onClick={() => navigate('/avaliacao/theo-a')}>
          Avaliação do semestre
        </Button>
      )}
    </WebScreen>
  )
}
