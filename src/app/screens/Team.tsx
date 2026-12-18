import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { cn } from '@/lib/utils'
import { ChevronRight } from 'lucide-react'
import { CheckmarkCircle02Icon, DashedLineCircleIcon, TaskEdit01Icon } from '@hugeicons/core-free-icons'
import { AnyIcon, type AnyIconType } from '../components/any-icon'
import { PageHeader, SectionTitle, WebScreen } from '../components/web'
import { Tabs, TabsIndicator, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ATHLETES,
  COACH,
  CRITERIA,
  REVIEW_DEADLINE,
  FORGOTTEN_DAYS,
  TEAM,
  EVALS,
  criterionLabel,
  findAthlete,
  TODAY_ISO,
  type AthleteProfile,
} from '../data'
import { lastDays, notesCount, useStore, type ReviewStatus } from '../store'
import { AthleteAvatar, AthletePhoto } from '../components/athlete-avatar'

const daysText = (d: number) => (d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`)



/**
 * A turma numa lista só (antes eram duas abas, Atletas e Avaliações, com a mesma lista). Cada atleta mostra a camisa,
 * a posição, o último registro e a situação da avaliação (o total de registros fica na ficha, para a linha caber). Em /turma, a lista vai pelo nome e o toque abre
 * a ficha; em /turma/avaliacoes (o link "Ver avaliações" do WhatsApp e o "Continuar" das Pendências da página Hoje), o cabeçalho fala das
 * avaliações, as pendentes vêm primeiro e o toque abre a avaliação. Quem está sem registro há mais de 3 semanas fica na
 * página Hoje.
 */
export function TeamScreen({ tab }: { tab: 'atletas' | 'avaliacoes' }) {
  const [params] = useSearchParams()
  // Listas filtradas (pendências da Hoje, "Ver registros" do WhatsApp): telas focadas, sem as abas.
  if (tab === 'atletas' && params.get('filtro')) return <RosterScreen />
  // As duas abas ficam na mesma tela (o mesmo WebScreen e as mesmas abas montadas), para o indicador deslizar entre elas.
  return (
    <WebScreen path={tab === 'avaliacoes' ? `${TEAM.toLowerCase()}/avaliacoes` : TEAM.toLowerCase()}>
      <TeamHeader tab={tab} />
      {tab === 'avaliacoes' ? <ReviewsBody /> : <RosterScreen embedded />}
    </WebScreen>
  )
}

/** Cabeçalho da turma com as abas Elenco e Avaliações (como Roster e Evaluations no Byga). Trocar de aba troca de rota
 * sem empilhar no histórico (o voltar leva de onde a pessoa veio) e sem a barra de carregamento. */
function TeamHeader({ tab }: { tab: 'atletas' | 'avaliacoes' }) {
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title={TEAM} sub={`${ATHLETES.length} atletas · treinador ${COACH}`} />
      <Tabs value={tab} onValueChange={(v) => navigate(v === 'atletas' ? '/turma' : '/turma/avaliacoes', { replace: true, state: { transition: 'none' } })}>
        <TabsList className="relative w-full p-[3px]">
          <TabsIndicator />
          <TabsTrigger value="atletas" className="z-10 h-full text-muted-foreground data-active:bg-transparent data-active:text-foreground">
            Elenco
          </TabsTrigger>
          <TabsTrigger value="avaliacoes" className="z-10 h-full text-muted-foreground data-active:bg-transparent data-active:text-foreground">
            Avaliações
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </>
  )
}

/**
 * Elenco da turma (/turma): foto, nome, camisa, posição e último registro. Sem etiqueta de
 * avaliação (isso fica nas Avaliações do semestre, para as duas páginas não parecerem a mesma lista). O toque abre a
 * ficha. Com `?filtro=`, só os atletas de uma pendência da página Hoje (sem registro, sem autorização) ou do "Ver
 * registros" do WhatsApp (os do áudio de hoje).
 */
/** Posições na ordem do campo, do gol ao ataque (os chips do Elenco mostram só as que existem na turma). */
const POSITION_ORDER = ['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meia', 'Atacante']

function RosterScreen({ embedded }: { embedded?: boolean }) {
  const navigate = useNavigate()
  const s = useStore()
  const [params] = useSearchParams()
  const filter = params.get('filtro')
  // Chips de posição (só no Elenco): as posições da turma, na ordem do campo, do gol ao ataque. Um por vez.
  const [pos, setPos] = useState<string | null>(null)
  const positions = POSITION_ORDER.filter((p) => ATHLETES.some((x) => x.position === p))
  const list = [...ATHLETES]
    .filter((x) => !embedded || !pos || x.position === pos)
    .filter((x) =>
      filter === 'sem-registro'
        ? lastDays(s, x.id) > FORGOTTEN_DAYS
        : filter === 'sem-autorizacao'
          ? !s.consent[x.id]
          : filter === 'hoje'
            ? s.newNotes.some((n) => n.athlete === x.id)
            : true,
    )
    // Sem registro: quem está há mais tempo primeiro (a tarefa 2 pede o mais esquecido). As outras, por nome.
    .sort((x, y) => (filter === 'sem-registro' ? lastDays(s, y.id) - lastDays(s, x.id) : 0) || x.fullName.localeCompare(y.fullName))

  const rosterList = (
      <ul data-tour="elenco" className="-mx-2 flex flex-col">
      {list.map((x) => (
        <li key={x.id} className="relative after:absolute after:right-2 after:bottom-0 after:left-15 after:h-px after:bg-border last:after:hidden">
          <button type="button" onClick={() => navigate(`/atleta/${x.id}`)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-muted">
            <AthleteAvatar athlete={x} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-baseline gap-1.5 truncate font-medium">
                <span className="truncate">{x.fullName}</span>
                {x.profile && <span className="text-sm font-normal tabular-nums text-muted-foreground">#{x.profile.number}</span>}
              </span>
              <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                <span className="truncate">
                  {x.position} · {filter === 'sem-autorizacao' ? 'família ainda não autorizou' : `último registro ${daysText(lastDays(s, x.id))}`}
                </span>
                {/* Mais de 3 semanas sem registro: a mesma bolinha amarela da pendência na página Hoje. */}
                {filter !== 'sem-autorizacao' && lastDays(s, x.id) > FORGOTTEN_DAYS && (
                  <span className="size-2 shrink-0 rounded-full bg-yellow-400" aria-label="Há mais de 3 semanas sem registro" />
                )}
              </span>
            </span>
            <ChevronRight strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  )
  if (embedded)
    return (
      <>
        <div className="-mx-5 -mt-2 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]" role="group" aria-label="Filtrar por posição">
          {[null, ...positions].map((p) => {
            const on = pos === p
            return (
              <button
                key={p ?? 'todos'}
                type="button"
                aria-pressed={on}
                onClick={() => setPos(p)}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
                  on ? 'bg-neutral-950 text-white' : 'bg-neutral-100 text-neutral-700 active:bg-neutral-200',
                )}
              >
                {p ?? 'Todos'}
              </button>
            )
          })}
        </div>
        {rosterList}
      </>
    )
  return (
    <WebScreen path={TEAM.toLowerCase()}>
      {filter === 'sem-registro' ? (
        <PageHeader over={TEAM} title="Sem registro" sub="Há mais de 3 semanas sem nenhuma anotação. Vale olhar para eles no próximo treino." />
      ) : filter === 'hoje' ? (
        <PageHeader over={TEAM} title="Registros de hoje" sub="Os atletas do áudio de hoje. Toque para ver a ficha com o registro novo." />
      ) : filter === 'sem-autorizacao' ? (
        <PageHeader over={TEAM} title="Sem autorização" sub="A família ainda não autorizou. Nada vai para ela até autorizar." />
      ) : null}

      {rosterList}
    </WebScreen>
  )
}

/** Grupos das Avaliações do semestre, na ordem do que falta fazer. */
const REVIEW_GROUPS: { title: string; states: ReviewStatus[]; icon: AnyIconType; tone: string; hint: string }[] = [
  { title: 'Em rascunho', states: ['rascunho'], icon: TaskEdit01Icon, tone: 'text-yellow-600', hint: 'Rascunho pronto: falta revisar e dar as notas' },
  { title: 'Poucos registros', states: ['poucos-registros'], icon: DashedLineCircleIcon, tone: 'text-red-600', hint: 'Ainda sem rascunho' },
  { title: 'Enviadas', states: ['aprovada', 'aguardando-familia', 'liberada'], icon: CheckmarkCircle02Icon, tone: 'text-green-600', hint: '' },
]

/**
 * Avaliações do semestre (/turma/avaliacoes): o fechamento, em forma de checklist, diferente do elenco. Barra de
 * enviadas, prazo e a lista agrupada por situação (em rascunho, poucos registros, enviadas), sem fotos, com um ícone
 * de situação em cada linha. O toque abre a avaliação. É o destino de "Ver avaliações" (tarefa 3) e da pendência de
 * avaliações da página Hoje.
 */
function ReviewsBody() {
  const navigate = useNavigate()
  const s = useStore()
  const sent = ATHLETES.filter((x) => s.reviews[x.id] !== 'rascunho' && s.reviews[x.id] !== 'poucos-registros').length

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium whitespace-nowrap tabular-nums">
            {sent} de {ATHLETES.length} enviadas
          </span>
          <span className="truncate text-muted-foreground">Prazo {REVIEW_DEADLINE}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-neutral-100">
          <div className="h-full rounded-full bg-neutral-950 transition-[width]" style={{ width: `${(sent / ATHLETES.length) * 100}%` }} />
        </div>
      </div>

      {REVIEW_GROUPS.map((g) => {
        const list = ATHLETES.filter((x) => g.states.includes(s.reviews[x.id])).sort((x, y) => x.fullName.localeCompare(y.fullName))
        if (list.length === 0) return null
        return (
          <section key={g.title} data-tour={`grupo-${g.states[0]}`} className="flex flex-col gap-2">
            <SectionTitle aside={`${list.length}`}>{g.title}</SectionTitle>
            {g.hint && <p className="-mt-1 truncate text-sm text-muted-foreground">{g.hint}</p>}
            <ul className="flex flex-col overflow-hidden rounded-2xl border">
              {list.map((x) => (
                <li key={x.id} className="relative after:absolute after:right-4 after:bottom-0 after:left-12 after:h-px after:bg-border last:after:hidden">
                  <button type="button" onClick={() => navigate(`/avaliacao/${x.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-muted">
                    <AnyIcon icon={g.icon} className={cn('size-5 shrink-0', g.tone)} />
                    <span className="flex min-w-0 flex-1 items-baseline gap-2">
                      <span className="truncate text-[15px] font-medium">{x.fullName}</span>
                      <span className="truncate text-[13px] text-muted-foreground">{x.position}</span>
                    </span>
                    <ChevronRight strokeWidth={1.75} className="size-5 shrink-0 text-neutral-400" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}

/**
 * Ficha do atleta: os registros do semestre organizados pelos critérios do clube. Só texto (o áudio é apagado), sem
 * etiquetas como "evoluiu" tiradas de um treino só. Os registros de hoje (tarefa 1) entram no topo.
 */
/** Idade no ano de hoje do protótipo (o ano da data de hoje do content/clube.json). */
const ageIn = (born: number) => Number(TODAY_ISO.slice(0, 4)) - born

/**
 * Tempo no clube até a data de hoje do protótipo, a partir de "DD/MM/AAAA": com 1 ano ou mais, anos e meses; com menos
 * de 1 ano, meses e dias; com menos de 1 mês, só os dias. Singular e plural corretos.
 */
function timeInClub(since: string) {
  const [d, m, y] = since.split('/').map(Number)
  const [ty, tm, td] = TODAY_ISO.split('-').map(Number)
  let months = (ty - y) * 12 + (tm - m)
  let days = td - d
  if (days < 0) {
    months -= 1
    days += new Date(ty, tm - 1, 0).getDate()
  }
  const years = Math.floor(months / 12)
  const rest = months % 12
  const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`
  const join = (a: string, b: string | null) => (b ? `${a} e ${b}` : a)
  if (years > 0) return join(n(years, 'ano', 'anos'), rest ? n(rest, 'mês', 'meses') : null)
  if (months > 0) return join(n(months, 'mês', 'meses'), days ? n(days, 'dia', 'dias') : null)
  return n(days, 'dia', 'dias')
}

/**
 * Dados do atleta, do cadastro do clube (inventados): o tempo no clube (calculado até hoje), nascimento e idade, pé,
 * altura e peso com a data da medição (o número da camisa fica na foto). Só números, sem faixa colorida, sem IMC e sem comparação com outros atletas. Fica para treinador e
 * coordenação; a família não vê esta ficha.
 */
function AthleteData({ profile: p }: { profile: AthleteProfile }) {
  const rows: [string, string][] = [
    ['Nascimento', `${p.born} · ${ageIn(p.born)} anos`],
    ['Pé', p.foot === 'ambos' ? 'os dois' : p.foot],
    ['Altura', `${(p.heightCm / 100).toFixed(2).replace('.', ',')} m`],
    ['Peso', `${p.weightKg} kg`],
  ]
  const [, mm, yyyy] = p.since.split('/')
  return (
    <section className="flex flex-col gap-2">
      {/* O badge "medido em" vai colado ao título (vale para altura e peso). */}
      <div className="flex items-center gap-2">
        <h2 className="font-heading text-[17px] font-semibold whitespace-nowrap">Dados do atleta</h2>
        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-neutral-700">medido em {p.measuredOn}</span>
      </div>
      <p className="-mt-1 truncate text-sm">
        <span className="font-medium text-neutral-700">No clube há {timeInClub(p.since)}</span>
        <span className="text-muted-foreground">
          {' '}
          · desde {mm}/{yyyy}
        </span>
      </p>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl bg-neutral-100 p-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex min-w-0 flex-col">
            <dt className="text-xs text-neutral-600">{k}</dt>
            <dd className="truncate text-[15px] font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">Cadastro do clube · visível para treinador e coordenação</p>
    </section>
  )
}

/** A linha da ficha diz a situação no próprio título (uma linha só). */
const STATUS_TITLE: Record<ReviewStatus, string> = {
  rascunho: 'Avaliação em rascunho',
  aprovada: 'Avaliação do semestre enviada',
  'aguardando-familia': 'Avaliação do semestre enviada',
  liberada: 'Avaliação do semestre enviada',
  'poucos-registros': 'Poucos registros para avaliar',
}

export function AthleteScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const s = useStore()
  const x = findAthlete(id)
  if (!x) return null
  const today = s.newNotes.filter((n) => n.athlete === x.id).map((n) => ({ date: 'Hoje', criterion: n.criterion, text: n.text }))
  const notes = [...today, ...[...EVALS[x.id].notes].reverse()]

  return (
    <WebScreen
      path={`atleta/${x.id}`}
    >
      <PageHeader
        over={`${TEAM} · ${x.position}`}
        title={x.fullName}
        media={<AthletePhoto athlete={x} />}
        sub={`${notesCount(s, x.id)} registros · último ${daysText(lastDays(s, x.id))}`}
      />
      {/* O caminho da ficha para a avaliação: uma linha com a situação (a avaliação já mostra a nota do 1º semestre). */}
      <button
        type="button"
        onClick={() => navigate(`/avaliacao/${x.id}`)}
        className="flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left active:bg-muted"
      >
        {(() => {
          // O ícone da esquerda é a situação, com o mesmo ícone e a mesma cor do grupo na lista de avaliações.
          const g = REVIEW_GROUPS.find((grp) => grp.states.includes(s.reviews[x.id]))!
          return <AnyIcon icon={g.icon} className={cn('size-5 shrink-0', g.tone)} />
        })()}
        <span className="min-w-0 flex-1 truncate text-[15px] leading-snug font-medium">{STATUS_TITLE[s.reviews[x.id]]}</span>
        <ChevronRight strokeWidth={1.75} className="size-5 shrink-0 text-neutral-400" />
      </button>
      {x.profile && <AthleteData profile={x.profile} />}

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

    </WebScreen>
  )
}
