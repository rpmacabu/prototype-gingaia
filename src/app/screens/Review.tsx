import { useState, Fragment } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { CheckmarkCircle02Icon, AiMagicIcon, Edit04Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { showToast } from '../components/toast'
import { PageHeader, SectionTitle, WebScreen } from '../components/web'
import { useTextKeyboard } from '../system/keyboard'
import { useParams } from 'react-router'
import { COACH, CRITERIA, EVALS, GRADES, GRADE_GUIDE, SEMESTER_TRAININGS, TEAM, criterionLabel, findAthlete, type CriterionId } from '../data'
import { REVIEW_LABEL, currentPersona, gradeOf, missingGrades, store, useStore } from '../store'
import { REVIEW_TONE } from '../components/tone'
import { AthletePhoto } from '../components/athlete-avatar'

/**
 * Avaliação do semestre de um atleta, no modelo do clube. O Ginga monta o texto de cada critério a partir dos registros
 * (e mostra de quais), o treinador edita se quiser e dá a nota de 1 a 5: a IA não dá nota. No fim, o roteiro para
 * conversar com a família e o envio para a coordenação. Depois de enviada, a página fica só de leitura.
 */
export function ReviewScreen() {
  const { id = '' } = useParams()
  const athlete = findAthlete(id)
  const e = EVALS[id]
  const s = useStore()
  const [tried, setTried] = useState(false)
  if (!athlete || !e) return null
  const status = s.reviews[id]
  const editable = status === 'rascunho' && !!e.draft && currentPersona(s) !== 'coordenacao'
  const missing = missingGrades(s, id)

  const send = () => {
    if (missing.length) {
      setTried(true)
      document.querySelector(`[data-criterion="${missing[0].id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    store.approve(id)
    showToast('Avaliação enviada à coordenação', { id: 'enviada' })
  }

  return (
    <WebScreen
      path={`avaliacao/${id}`}
      footer={
        editable ? (
          <>
            <Button size="lg" onClick={send}>
              Enviar para a coordenação
            </Button>
            {missing.length > 0 && (
              <p className={cn('text-center text-sm', tried ? 'font-medium text-red-600' : 'text-muted-foreground')}>
                {missing.length === 1 ? 'Falta dar 1 nota' : `Falta dar ${missing.length} notas`} para enviar
              </p>
            )}
          </>
        ) : undefined
      }
    >
      <PageHeader
        over="Avaliação do 2º semestre"
        overBrand
        title={athlete.fullName}
        sub={`${TEAM} · ${athlete.position}`}
        media={<AthletePhoto athlete={athlete} />}
      />

      {!e.draft ? (
        // Poucos registros: não há rascunho. Mostra o que existe e o caminho (combinar com a coordenação).
        <>
          <div className={cn('flex flex-col gap-1 rounded-xl p-3 text-sm ring-1 ring-inset', REVIEW_TONE['poucos-registros'])}>
            <span className="font-medium">Poucos registros para avaliar</span>
            <span>
              {e.notes.length === 1 ? 'Só 1 registro' : `Só ${e.notes.length} registros`} em {SEMESTER_TRAININGS} treinos. O Ginga não monta o rascunho com tão
              pouco: combine com a coordenação antes de avaliar.
            </span>
          </div>
          <section className="flex flex-col gap-2">
            <SectionTitle>Registros do semestre</SectionTitle>
            <ul className="flex flex-col gap-2 border-l-2 pl-3">
              {[...e.notes].reverse().map((n) => (
                <li key={n.date} className="flex flex-col">
                  <span className="text-xs font-medium text-muted-foreground">
                    {n.date} · {criterionLabel(n.criterion)}
                  </span>
                  <span className="text-[15px]">{n.text}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : editable ? (
        // Rascunho feito por IA: de onde saiu, o que fazer e a legenda da nota do clube (sem cor que julgue).
        <section data-tour="rascunho" className="flex flex-col gap-3 rounded-xl bg-neutral-100 p-3 text-sm text-neutral-700">
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <HugeiconsIcon icon={AiMagicIcon} strokeWidth={1.8} className="size-4.5 shrink-0 text-primary" />
              Rascunho feito por IA
            </span>
            <span className="truncate text-[13px] text-neutral-500 tabular-nums">
              Com base em {e.notes.length} registros em {SEMESTER_TRAININGS} treinos
            </span>
          </div>
          <p>Revise o texto e dê a nota de cada critério. Quem avalia é você.</p>
          <dl className="grid grid-cols-[2.5rem_1fr] gap-x-2 gap-y-0.5 border-t border-neutral-200 pt-2.5 text-[13px]">
            {GRADE_GUIDE.map((g) => (
              <Fragment key={g.range}>
                <dt className="font-semibold text-neutral-700 tabular-nums">{g.range}</dt>
                <dd className="text-neutral-500">{g.label}</dd>
              </Fragment>
            ))}
          </dl>
        </section>
      ) : (
        <div className={cn('flex items-start gap-2 rounded-xl p-3 text-sm ring-1 ring-inset', REVIEW_TONE[status])}>
          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="mt-0.5 size-5 shrink-0" />
          <div className="flex flex-col">
            <span className="text-base font-medium">{REVIEW_LABEL[status]}</span>
            <span>
              {status === 'aprovada'
                ? `Fechada pelo treinador ${COACH}. A família só recebe depois que a coordenação liberar.`
                : status === 'rascunho'
                  ? `O treinador ${COACH} ainda não fechou esta avaliação.`
                  : `Fechada pelo treinador ${COACH} e liberada pela coordenação.`}
            </span>
          </div>
        </div>
      )}

      {e.draft && <SectionTitle>Critérios do clube</SectionTitle>}
      {e.draft &&
        CRITERIA.map((c) => (
          <Criterion key={c.id} athlete={id} id={c.id} label={c.label} editable={editable} highlight={tried && !s.grades[id]?.[c.id]} />
        ))}

      {e.draft && e.talk.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionTitle>Para conversar com a família</SectionTitle>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px]">
            {e.talk.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </section>
      )}

    </WebScreen>
  )
}

function Criterion({ athlete, id, label, editable, highlight }: { athlete: string; id: CriterionId; label: string; editable: boolean; highlight: boolean }) {
  const s = useStore()
  const e = EVALS[athlete]
  const draft = e.draft![id]
  const text = s.edits[athlete]?.[id] ?? draft.text
  const grade = gradeOf(s, athlete, id)
  const [editing, setEditing] = useState(false)
  const [open, setOpen] = useState(false)
  const keys = useTextKeyboard()
  const sources = e.notes.filter((n) => n.criterion === id && draft.from.includes(n.date))

  return (
    <section data-criterion={id} className={cn('flex flex-col gap-3 rounded-2xl border p-4 transition-colors', highlight && 'border-red-400 bg-red-50/60')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold">{label}</h2>
        {editable && !editing && (
          <Button variant="ghost" size="sm" className="-mr-2" onClick={() => setEditing(true)}>
            <HugeiconsIcon icon={Edit04Icon} strokeWidth={1.8} data-icon="inline-start" />
            Editar
          </Button>
        )}
      </div>

      {editing ? (
        <div className="flex flex-col gap-2">
          <Textarea {...keys.props} autoFocus value={text} onChange={(ev) => store.setEdit(athlete, id, ev.target.value)} className="min-h-28 text-[15px]" />
          <Button
            size="sm"
            variant="outline"
            className="self-end"
            onClick={() => {
              keys.release()
              setEditing(false)
            }}
          >
            Pronto
          </Button>
        </div>
      ) : (
        <p className="text-[15px] leading-relaxed">{text}</p>
      )}

      {sources.length > 0 && (
        <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 self-start text-sm text-muted-foreground">
          De onde saiu ({sources.length} {sources.length === 1 ? 'registro' : 'registros'})
          {open ? <ChevronUp strokeWidth={1.75} className="size-4" /> : <ChevronDown strokeWidth={1.75} className="size-4" />}
        </button>
      )}
      {open && (
        <ul className="flex flex-col gap-2 border-l-2 pl-3 text-sm">
          {sources.map((n) => (
            <li key={n.date} className="flex flex-col">
              <span className="text-xs font-medium text-muted-foreground">{n.date}</span>
              <span>{n.text}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium">{editable ? 'Sua nota' : 'Nota do treinador'}</span>
          <span className="text-[13px] text-muted-foreground">1º semestre: {e.previous[id]}</span>
        </div>
        {editable ? (
          <div role="radiogroup" aria-label={`Nota de ${label}`} className="grid grid-cols-5 gap-1.5">
            {GRADES.map((g) => {
              const on = grade === g
              return (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  data-grade={g}
                  onClick={() => store.setGrade(athlete, id, g)}
                  className={cn(
                    'flex min-h-11 items-center justify-center rounded-xl border px-1 text-center text-[15px] leading-tight font-medium tabular-nums transition-colors',
                    on ? 'border-neutral-950 bg-neutral-950 text-white' : 'active:bg-muted',
                  )}
                >
                  {g}
                </button>
              )
            })}
          </div>
        ) : (
          <span className="text-[15px]">{grade ? `${grade} de 5` : 'Ainda sem nota'}</span>
        )}
      </div>
    </section>
  )
}
