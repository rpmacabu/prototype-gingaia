import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'
import { useNavigate } from 'react-router'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Alert02Icon, UserLock01Icon, TaskEdit01Icon } from '@hugeicons/core-free-icons'
import { AnyIcon, type AnyIconType } from '../components/any-icon'
import { SectionTitle, WebScreen, WhatsAppButton } from '../components/web'
import { showToast } from '../components/toast'
import { ATHLETES, COACH, COACH_OTHER_TEAMS, FORGOTTEN_DAYS, REVIEW_DEADLINE, TEAM } from '../data'
import { lastDays, useStore } from '../store'
import { TONE } from '../components/tone'
import { ClubCrest } from '../components/club-crest'
import { useClub } from '../club'

/** Uma linha de "Pendências": ícone de traço, o quê (em cima) e o detalhe em cinza (embaixo), e a seta; a linha toda abre o destino. */
function PendingRow({ id, icon, warn, children, sub, onClick }: { id: string; icon: AnyIconType; warn?: boolean; children: ReactNode; sub: ReactNode; onClick: () => void }) {
  return (
    <li className="relative after:absolute after:right-4 after:bottom-0 after:left-12 after:h-px after:bg-border last:after:hidden">
      <button type="button" data-pendencia={id} onClick={onClick} className="flex w-full items-start gap-3 px-4 py-3 text-left active:bg-muted">
        <AnyIcon icon={icon} className="mt-0.5 size-5 shrink-0 text-neutral-400" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-center gap-1.5 text-[15px] leading-snug font-medium whitespace-nowrap tabular-nums">
            {children}
            {/* Alerta: bolinha amarela ao lado do título (só em "sem registro"). */}
            {warn && <span className="size-2 shrink-0 rounded-full bg-yellow-400" aria-label="Atenção" />}
          </span>
          <span className="truncate text-[13px] text-muted-foreground">{sub}</span>
        </span>
        <ChevronRight strokeWidth={1.75} className="size-5 shrink-0 self-center text-neutral-400" />
      </button>
    </li>
  )
}

type Pending = { forgotten: number; drafts: number; noConsent: number }

/**
 * Card de uma turma, em accordion: o cabeçalho (nome na cor do clube, atletas e avaliações, barra de progresso, quantas
 * pendências) abre e fecha; dentro, as pendências daquela turma (só as que existem) e o rodapé "Ver turma". A Sub-11 começa
 * aberta. `go`: para onde vai cada toque (a Sub-11 abre de verdade; as outras só avisam).
 */
function TeamCard({
  team,
  athletes,
  closed,
  pending,
  defaultOpen,
  go,
}: {
  team: string
  athletes: number
  closed: number
  pending: Pending
  defaultOpen?: boolean
  go: (to: 'turma' | 'sem-registro' | 'avaliacoes' | 'sem-autorizacao') => void
}) {
  const [open, setOpen] = useState(!!defaultOpen)
  const reduce = useReducedMotion()
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const count = (pending.forgotten > 0 ? 1 : 0) + (pending.drafts > 0 ? 1 : 0) + (pending.noConsent > 0 ? 1 : 0)
  return (
    <section className="overflow-hidden rounded-2xl border" data-turma={team} data-tour={`turma-${team}`}>
      {/* Cabeçalho (sempre visível): abre e fecha. */}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-muted"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-center gap-2">
            <span className="text-[20px] leading-tight font-bold text-primary">{team}</span>
            {/* Quantas pendências: pílula amarela de aviso (a mesma dos avisos do site), ao lado do nome. */}
            {count > 0 && (
              <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset tabular-nums', TONE.warn)}>{plural(count, 'pendência', 'pendências')}</span>
            )}
          </span>
          <span className="truncate text-[13px] text-muted-foreground tabular-nums">
            {athletes} atletas · {closed} de {athletes} avaliações{count === 0 && ' · nada pendente'}
          </span>
        </span>
        <ChevronDown strokeWidth={1.75} className={cn('size-5 shrink-0 text-neutral-400 transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-180')} />
      </button>
      {/* Conteúdo: as pendências da turma e, no fim, o caminho para a turma. */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="conteudo"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <ul className="flex flex-col border-t">
              {pending.forgotten > 0 && (
                <PendingRow id="sem-registro" sub="Há mais de 3 semanas" icon={Alert02Icon} warn onClick={() => go('sem-registro')}>
                  {plural(pending.forgotten, 'atleta', 'atletas')} sem registro
                </PendingRow>
              )}
              {pending.drafts > 0 && (
                <PendingRow id="avaliacoes" sub={`Prazo ${REVIEW_DEADLINE}`} icon={TaskEdit01Icon} onClick={() => go('avaliacoes')}>
                  {plural(pending.drafts, 'avaliação', 'avaliações')} em rascunho
                </PendingRow>
              )}
              {pending.noConsent > 0 && (
                <PendingRow id="sem-autorizacao" sub="Envio bloqueado até autorizarem" icon={UserLock01Icon} onClick={() => go('sem-autorizacao')}>
                  {plural(pending.noConsent, 'família sem autorização', 'famílias sem autorização')}
                </PendingRow>
              )}
            </ul>
            {/* Rodapé do card, só com o card aberto: o caminho para a turma, sem ícone, na cor do clube. */}
            <button
              type="button"
              onClick={() => go('turma')}
              className="flex w-full items-center gap-3 border-t border-neutral-200 bg-neutral-100 px-4 py-3 text-left active:bg-neutral-200"
            >
              <span className="flex-1 text-[15px] font-medium text-primary">Ver turma</span>
              <ChevronRight strokeWidth={1.75} className="size-5 shrink-0 text-primary" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/**
 * Página "Hoje" do treinador, a que o lembrete antes do treino abre. Só o principal, o resto entra por toque
 * (progressive disclosure): "Minhas turmas", um card por turma com as pendências dela (por turma, porque o treinador
 * treina uma turma por vez e o lembrete é antes do treino de uma turma). Sub-11 primeiro (a do teste, com dados do
 * protótipo); Sub-12 e Sub-14 são inventadas, com pendências inventadas, e só avisam ao toque. Por que cada parte
 * existe: CLAUDE.md.
 */
export function HomeScreen() {
  const club = useClub()
  const navigate = useNavigate()
  const s = useStore()

  const mine: Pending = {
    forgotten: ATHLETES.filter((x) => lastDays(s, x.id) > FORGOTTEN_DAYS).length,
    drafts: ATHLETES.filter((x) => s.reviews[x.id] === 'rascunho').length,
    noConsent: ATHLETES.filter((x) => !s.consent[x.id]).length,
  }
  const closed = ATHLETES.filter((x) => s.reviews[x.id] !== 'rascunho' && s.reviews[x.id] !== 'poucos-registros').length
  const ROUTES = { turma: '/turma', 'sem-registro': '/turma?filtro=sem-registro', avaliacoes: '/avaliacoes', 'sem-autorizacao': '/turma?filtro=sem-autorizacao' } as const
  const notHere = () => showToast(`Só a ${TEAM} está disponível`, { id: 'outra-turma', tone: 'warn' })
  // Sub-11 primeiro (a do teste); depois as outras, em ordem de idade (Sub-12, Sub-14).
  const others = [...COACH_OTHER_TEAMS].sort((a, b) => a.team.localeCompare(b.team, 'pt-BR', { numeric: true }))

  return (
    <WebScreen path="hoje">
      {/* Escudo ao lado do nome; em cima, o nome do clube no lugar da data (pedido do Rafael, 18/12). */}
      <header className="flex items-center gap-3">
        {/* Escudo num círculo branco, sem sombra; o WhatsApp fica do lado oposto. */}
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white">
          <ClubCrest size={30} />
        </span>
        {/* Nome do clube e "Olá, Marcos" juntos, na altura do círculo (48 px). */}
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="truncate text-sm leading-4 font-medium text-brand-800">{club.name}</p>
          <h1 className="text-[26px] leading-8 font-bold tracking-tight">
            Olá, <span className="text-primary">{COACH}</span>
          </h1>
        </div>
        <WhatsAppButton />
      </header>

      <section className="flex flex-col gap-4">
        <SectionTitle>Minhas turmas</SectionTitle>
        <TeamCard team={TEAM} athletes={ATHLETES.length} closed={closed} pending={mine} defaultOpen go={(to) => navigate(ROUTES[to])} />
        {others.map((t) => (
          <TeamCard
            key={t.team}
            team={t.team}
            athletes={t.athletes}
            closed={t.closed}
            pending={{ forgotten: t.pending.forgotten.length, drafts: t.pending.drafts.length, noConsent: t.pending.noConsent.length }}
            go={notHere}
          />
        ))}
      </section>
    </WebScreen>
  )
}
