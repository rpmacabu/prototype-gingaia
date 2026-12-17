import { useState } from 'react'
import { useNavigate } from 'react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowDown01Icon, ArrowUp01Icon, CheckmarkCircle02Icon, PencilEdit02Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { showToast } from '../components/toast'
import { PageHeader, SectionTitle, WebScreen } from '../components/web'
import { useTextKeyboard } from '../system/keyboard'
import { COACH, CRITERIA, GRADES, GRADE_GUIDE, SEMESTER_TRAININGS, TEAM, THEO_DRAFT, THEO_NOTES, THEO_PREVIOUS, THEO_TALK, type CriterionId } from '../data'
import { REVIEW_LABEL, currentPersona, missingGrades, store, useStore } from '../store'

/**
 * Avaliação do semestre do Theo A., no modelo do clube. O Ginga monta o texto de cada critério a partir dos registros
 * (e mostra de quais), o treinador edita se quiser e dá a nota de 1 a 10: a IA não dá nota. No fim, o roteiro para
 * conversar com a família e o envio para a coordenação. Depois de enviada, a página fica só de leitura.
 */
export function ReviewScreen() {
  const navigate = useNavigate()
  const s = useStore()
  const status = s.reviews['theo-a']
  const editable = status === 'rascunho' && currentPersona(s) !== 'coordenacao'
  const missing = missingGrades(s)
  const [tried, setTried] = useState(false)

  const send = () => {
    if (missing.length) {
      setTried(true)
      document.querySelector(`[data-criterion="${missing[0].id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    store.approve('theo-a')
    showToast('Avaliação enviada para a coordenação', { id: 'enviada' })
  }

  return (
    <WebScreen
      url="ginga.app/serra-azul/avaliacao/theo-a"
      footer={
        editable ? (
          <>
            {missing.length > 0 && (
              <p className="text-center text-sm text-muted-foreground">
                {missing.length === 1 ? 'Falta dar 1 nota' : `Falta dar ${missing.length} notas`} para enviar
              </p>
            )}
            <Button size="lg" onClick={send} variant={missing.length ? 'secondary' : 'default'}>
              Enviar para a coordenação
            </Button>
          </>
        ) : undefined
      }
    >
      <PageHeader over="Avaliação do 2º semestre · modelo do clube" title="Theo A." sub={`${TEAM} · Zagueiro`} />

      {editable ? (
        <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
          Rascunho feito pelo Ginga a partir de {THEO_NOTES.length} registros seus em {SEMESTER_TRAININGS} treinos. Revise o texto e dê
          uma nota de 1 a 10 em cada critério. O Ginga não dá nota: quem avalia é você.
          <span className="mt-2 flex flex-col text-[13px]">
            {GRADE_GUIDE.map((g) => (
              <span key={g.range}>
                {g.range}: {g.label}
              </span>
            ))}
          </span>
        </p>
      ) : (
        <div className="flex items-start gap-2 rounded-xl border p-3 text-sm">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="mt-0.5 size-5 shrink-0" />
          <div className="flex flex-col">
            <span className="font-medium">{REVIEW_LABEL[status]}</span>
            <span className="text-muted-foreground">
              {status === 'aprovada'
                ? `Fechada pelo treinador ${COACH}. A família só recebe depois que a coordenação liberar.`
                : status === 'rascunho'
                  ? `O treinador ${COACH} ainda não fechou esta avaliação.`
                  : `Fechada pelo treinador ${COACH} e liberada pela coordenação.`}
            </span>
          </div>
        </div>
      )}

      {CRITERIA.map((c) => (
        <Criterion key={c.id} id={c.id} label={c.label} editable={editable} highlight={tried && !s.grades[c.id]} />
      ))}

      <section className="flex flex-col gap-2">
        <SectionTitle>Para conversar com a família</SectionTitle>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px]">
          {THEO_TALK.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      {!editable && (
        <Button size="lg" variant="outline" onClick={() => navigate(-1)}>
          Voltar
        </Button>
      )}
    </WebScreen>
  )
}

function Criterion({ id, label, editable, highlight }: { id: CriterionId; label: string; editable: boolean; highlight: boolean }) {
  const s = useStore()
  const draft = THEO_DRAFT[id]
  const text = s.edits[id] ?? draft.text
  const [editing, setEditing] = useState(false)
  const [open, setOpen] = useState(false)
  const keys = useTextKeyboard()
  const sources = THEO_NOTES.filter((n) => n.criterion === id && draft.from.includes(n.date))

  return (
    <section data-criterion={id} className={cn('flex flex-col gap-3 rounded-2xl border p-4 transition-colors', highlight && 'border-foreground')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold">{label}</h2>
        {editable && !editing && (
          <Button variant="ghost" size="sm" className="-mr-2" onClick={() => setEditing(true)}>
            <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={2} data-icon="inline-start" />
            Editar
          </Button>
        )}
      </div>

      {editing ? (
        <div className="flex flex-col gap-2">
          <Textarea {...keys.props} autoFocus value={text} onChange={(e) => store.setEdit(id, e.target.value)} className="min-h-28 text-[15px]" />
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

      <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 self-start text-sm text-muted-foreground">
        De onde saiu ({sources.length} {sources.length === 1 ? 'registro' : 'registros'})
        <HugeiconsIcon icon={open ? ArrowUp01Icon : ArrowDown01Icon} strokeWidth={2} className="size-4" />
      </button>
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
          <span className="text-[13px] text-muted-foreground">1º semestre: {THEO_PREVIOUS[id]}</span>
        </div>
        {editable ? (
          <div role="radiogroup" aria-label={`Nota de ${label}`} className="grid grid-cols-5 gap-1.5">
            {GRADES.map((g) => {
              const on = s.grades[id] === g
              return (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  data-grade={g}
                  onClick={() => store.setGrade(id, g)}
                  className={cn(
                    'flex min-h-11 items-center justify-center rounded-xl border px-1 text-center text-[15px] leading-tight font-medium tabular-nums transition-colors',
                    on ? 'border-primary bg-primary text-primary-foreground' : 'active:bg-muted',
                  )}
                >
                  {g}
                </button>
              )
            })}
          </div>
        ) : (
          <span className="text-[15px]">{s.grades[id] ? `${s.grades[id]} de 10` : 'Ainda sem nota'}</span>
        )}
      </div>
    </section>
  )
}
