import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Loading03Icon, PlayIcon, StopIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { useDevice } from '@/core/device'
import { cn } from '@/lib/utils'
import { PERSONA_ACTOR, PERSONA_HOME, PERSONA_LABEL, TASKS, type Persona } from '@/app/data'
import { forgetClub } from '@/app/club'
import { store, useStore, currentPersona } from '@/app/store'
import { leaveWeb } from '@/app/components/web'
import { CYCLE_ORDER, TestIcon } from './test-icons'
import { isPlaying, setPlaying, useDemo, usePlaying } from './autoplay/demo'
import { hideFinger, resetStop, sleep, stopRun, STOPPED } from './autoplay/person'
import { SCRIPTS } from './autoplay/scripts'
import { EndScreen, StartScreen } from './StartScreen'
import { endTour } from './Tour'

/** Leva o app à tela de partida de quem está com o celular na tarefa da vez (ou na do perfil pedido), sem animação. */
export function useGoHome() {
  const navigate = useNavigate()
  return (persona?: Persona) => {
    const p = persona ?? currentPersona(store.get())
    // Aviso da tarefa anterior (ex.: "Avaliação enviada") não aparece na próxima.
    toast.dismiss()
    // Começa um histórico novo do navegador: o voltar do Safari não leva à tela de outro ator nem da tarefa anterior.
    leaveWeb()
    navigate(PERSONA_HOME[p], { state: { transition: 'none' } })
  }
}

/**
 * Sem "Começar" (pedido do Rafael, 18/12): no teste, a tarefa da vez começa sozinha, ao entrar no teste e a cada
 * "Próxima". O celular vai para o ponto de partida dela. Com participante, quem modera pede para ler a tarefa antes.
 */
export function useAutoStart() {
  const { introDone, freeMode, taskIndex, taskStarted } = useStore()
  const goHome = useGoHome()
  const pending = introDone && !freeMode && !taskStarted && !!TASKS[taskIndex]
  useEffect(() => {
    if (!pending) return
    store.startTask()
    goHome()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, taskIndex])
  // Fim das tarefas: por baixo da tela final, o app volta ao WhatsApp, para a barra de status não mostrar a cor e o
  // "◀ WhatsApp" da página em que a última tarefa terminou (como na tela inicial).
  const done = introDone && !freeMode && !TASKS[taskIndex]
  useEffect(() => {
    if (done) goHome('treinador')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])
}

/**
 * A tarefa da vez foi cumprida (pedido do Rafael, 18/12: deixar claro quando a pessoa conseguiu). Vale também pelo
 * "Ver fazendo" e pelo Play. 1: registros guardados depois do "Está certo" (áudio ou texto). 2: a página do Heitor
 * Barbosa aberta. 3: a avaliação do Theo Almeida enviada para a coordenação. 4: a avaliação do Theo liberada pela
 * coordenação para a família. 5: a devolutiva do Theo aberta pela família, depois de autorizar.
 */
export function useTaskSuccess() {
  const s = useStore()
  const { pathname } = useLocation()
  const task = TASKS[s.taskIndex]
  if (!task || !s.taskStarted || s.freeMode) return false
  if (task.id === 'registrar') return s.audioStep === 'done' && s.newNotes.length > 0
  if (task.id === 'lembrete') return pathname === '/atleta/heitor'
  if (task.id === 'avaliar') return s.reviews['theo-a'] === 'aprovada'
  if (task.id === 'liberar') return s.reviews['theo-a'] === 'aguardando-familia' || s.reviews['theo-a'] === 'liberada'
  if (task.id === 'familia') return s.familyRead && !!s.consent['theo-a']
  return false
}

/** Círculo verde com o check, entrando com o mesmo pulo do logo da tela inicial. */
function SuccessMark() {
  const reduce = useReducedMotion()
  const [scope, animate] = useAnimate()
  useEffect(() => {
    if (reduce || !scope.current) return
    void animate(scope.current, { scale: [0.7, 1], rotate: [-15, 0] }, { type: 'spring', stiffness: 520, damping: 14, mass: 0.6 })
  }, [reduce, animate, scope])
  return (
    <span ref={scope} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
      <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.6} className="size-4" />
    </span>
  )
}

/** Recomeçar: como na primeira visita, esquece o clube, zera o teste e volta para a tela inicial. */
export function useRestart() {
  const goHome = useGoHome()
  return () => {
    cancelRun()
    endTour()
    forgetClub()
    store.reset()
    goHome('treinador')
  }
}

/** O card não tem mais a introdução: já abre na tarefa 1. As boas-vindas ficam só dentro do celular (TaskLock). */
function useIntro() {
  return false
}

/** Duração de cada metade da troca de etapa no card (sai a anterior, entra a nova): o título usa a mesma, para trocar
 * junto com o conteúdo. */
const STEP_S = 0.2

/** Título do card: "Boas-vindas" na introdução; no modo livre, "Modo livre"; depois, "Tarefas do teste". Troca com o
 * mesmo fade do conteúdo do card, ao mesmo tempo que ele. */
export function TasksTitle() {
  const intro = useIntro()
  const { freeMode } = useStore()
  const title = intro ? 'Boas-vindas' : freeMode ? 'Modo livre' : 'Tarefas do teste'
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={title}
        className="block"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: STEP_S, ease: 'easeOut' }}
      >
        {title}
      </motion.span>
    </AnimatePresence>
  )
}

/**
 * A altura do card acompanha o conteúdo com uma transição, em vez de pular a cada troca de etapa. Mede o conteúdo
 * (ResizeObserver) e anima a altura até ela. O p-1 / -m-1 dá folga para o anel de foco dos botões não ser cortado.
 */
function AnimatedHeight({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const [height, setHeight] = useState<number | 'auto'>('auto')
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <motion.div
      className="-m-1 overflow-hidden"
      initial={false}
      animate={{ height }}
      transition={reduce ? { duration: 0 } : { duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
    >
      <div ref={ref} className="p-1">
        {children}
      </div>
    </motion.div>
  )
}

/**
 * As tarefas do teste de usabilidade como um passo a passo: uma por vez, na ordem, sem mostrar as próximas (como no
 * Maze e no Lookback), para não dar pistas nem sobrecarregar. Antes de começar: o texto completo (cenário + pedido) e
 * "Começar", que leva o app ao estado inicial da tarefa. Durante: o mesmo texto (é o texto da tarefa), com "Próxima",
 * sem confirmação. Encerrar passa para a próxima (fade + leve deslize). Sem
 * parabéns nem acerto: o critério de sucesso fica com quem modera, e o status de cada uma fica guardado no store.
 */
export function TasksList({ onStart, onClose, allowDemo, footer }: { onStart?: () => void; onClose?: () => void; allowDemo?: boolean; footer?: boolean }) {
  const { taskIndex, taskStarted, freeMode } = useStore()
  const demo = useDemo() && !!allowDemo
  const playing = usePlaying()
  const [playError, setPlayError] = useState<{ id: string; run: number; msg: string } | null>(null)
  const { run } = useStore()
  const goHome = useGoHome()
  const restart = useRestart()
  const reduce = useReducedMotion()
  const success = useTaskSuccess()
  const task = TASKS[taskIndex]
  // No fim, o card mantém a altura da última tarefa (o "Voltar ao início" fica no lugar dos botões, nada pula).
  const rootRef = useRef<HTMLDivElement>(null)
  const lastHeight = useRef(0)
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (task) {
      el.style.minHeight = ''
      lastHeight.current = el.offsetHeight
    } else if (lastHeight.current) el.style.minHeight = `${lastHeight.current}px`
  })

  // Modo automático ("Auto mode"): o celular faz a tarefa sozinho e, no fim, ela é encerrada como no Próxima. Faltou algo na tela,
  // o Play para com o aviso, sem encerrar.
  const play = async () => {
    if (!task || playing) return
    setPlayError(null)
    setPlaying(true)
    try {
      await SCRIPTS[task.id]()
      await sleep(900)
      store.endTask('feita')
    } catch (e) {
      if (!(e instanceof Error && e.message === STOPPED)) setPlayError({ id: task.id, run, msg: e instanceof Error ? e.message : '' })
    } finally {
      hideFinger()
      resetStop()
      leaving = false
      setPlaying(false)
    }
  }

  // Primeira tela do card: a introdução do teste, antes da tarefa 1 (o título do card vira "Boas-vindas").
  const intro = useIntro()
  const actions = intro ? (
    // Introdução: empilhados, o principal ("Iniciar teste") em cima e o modo livre ("Quero só explorar",
    // com contorno) embaixo.
    <div className="flex flex-col gap-3">
      <Button onClick={() => store.finishIntro()}>Iniciar teste</Button>
      <Button
        variant="outline"
        onClick={() => {
          store.enterFreeMode()
          goHome()
          onStart?.()
        }}
      >
        Quero só explorar
      </Button>
    </div>
  ) : freeMode ? (
    // Modo livre (versão celular): quem está com o celular (treinador, coordenação, família) e o Recomeçar.
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {(Object.keys(PERSONA_HOME) as Persona[]).map((p) => (
          <Button
            key={p}
            variant="outline"
            className="justify-start"
            onClick={() => {
              store.setPersona(p)
              goHome(p)
            }}
          >
            {PERSONA_LABEL[p]}
          </Button>
        ))}
      </div>
      <Button variant="ghost" onClick={restart}>
        Recomeçar
      </Button>
    </div>
  ) : !task ? (
    // Fim: o "Voltar ao início" vira o botão principal, com a largura toda, no lugar dos botões da tarefa.
    <Button
      className="w-full"
      onClick={() => {
        store.reset()
        goHome()
      }}
    >
      Voltar ao início
    </Button>
  ) : taskStarted && demo ? (
    <div className="flex flex-col gap-2">
      {/* Auto mode: só o Play, com a largura toda. */}
      <Button className="w-full" disabled={playing} aria-busy={playing} onClick={play}>
        {playing ? (
          <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" data-icon="inline-start" />
        ) : (
          <HugeiconsIcon icon={PlayIcon} strokeWidth={2} data-icon="inline-start" />
        )}
        Play
      </Button>
      {/* Aviso só da tarefa (e da rodada do teste) em que o Play parou. */}
      {playError && playError.id === task.id && playError.run === run && (
        <p className="text-sm text-destructive">{playError.msg} O Play parou.</p>
      )}
    </div>
  ) : taskStarted ? (
    // Sem Pular e sem confirmação: "Próxima" encerra a tarefa e passa para a seguinte (na última, vai para o fim).
    // Antes de cumprir, fica flat (a pessoa pode desistir); depois, vira o principal.
    // "Anterior" à esquerda (a partir da tarefa 2, pedido do Rafael, 18/12): volta à tarefa anterior, do começo, com o
    // ator dela; o sucesso é zerado para ser detectado de novo.
    <div className="flex gap-2">
      {taskIndex > 0 && (
        <Button
          variant="ghost"
          className="shrink-0"
          onClick={() => {
            cancelRun()
            store.prevTask()
          }}
        >
          <ChevronLeft strokeWidth={1.75} data-icon="inline-start" />
          Anterior
        </Button>
      )}
      <Button
        className="flex-1"
        variant={success ? 'default' : 'ghost'}
        onClick={() => {
          // Com o automático rodando, para antes de passar (senão ele seguia por trás da tela seguinte).
          cancelRun()
          store.endTask(success ? 'feita' : 'pulada')
        }}
      >
        {taskIndex === TASKS.length - 1 ? (
          'Encerrar'
        ) : (
          <>
            Próxima tarefa
            <ChevronRight strokeWidth={1.75} data-icon="inline-end" />
          </>
        )}
      </Button>
    </div>
  ) : (
    <Button
      onClick={() => {
        store.finishIntro()
        store.startTask()
        goHome()
        onStart?.()
      }}
    >
      Começar
    </Button>
  )

  const stepKey = intro ? 'intro' : freeMode ? 'livre' : task ? task.id : 'fim'
  const actionsKey = intro || freeMode || !task ? stepKey : `${task.id}-${taskStarted ? (demo ? 'play' : 'end') : 'start'}`

  return (
    // A altura anima entre as etapas (AnimatedHeight). No fim, o card mantém a altura da última tarefa e o "Voltar ao início"
    // fica onde estavam os botões (nada pula).
    <AnimatedHeight>
      <div ref={rootRef} className="flex flex-col">
        {/* Troca de etapa (introdução, tarefa, modo livre, fim): texto e botões saem e entram juntos, com fade + leve
            deslize para cima, ao mesmo tempo que o título do card. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stepKey}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: STEP_S, ease: 'easeOut' }}
            className="flex flex-1 flex-col gap-4"
          >
            {intro ? null : freeMode ? (
              // O título do card já diz "Modo livre".
              <p className="text-sm text-muted-foreground">
                Escolha quem está com o celular. Recomeçar volta para a tela inicial.
              </p>
            ) : task ? (
              <>
                <div className="flex flex-col gap-2">
                  <span className="text-sm text-muted-foreground">
                    Tarefa {taskIndex + 1} de {TASKS.length}
                  </span>
                  {/* Progresso: as encerradas preenchidas, a da vez destacada, as próximas vazias. */}
                  <div className="flex gap-1.5" aria-hidden>
                    {TASKS.map((t, i) => (
                      <span
                        key={t.id}
                        className={cn(
                          'h-1 flex-1 rounded-full',
                          i < taskIndex ? 'bg-foreground/40' : i === taskIndex ? 'bg-foreground' : 'bg-muted',
                        )}
                      />
                    ))}
                  </div>
                </div>
                {success && (
                  <div className="flex items-center gap-3 rounded-xl bg-green-50 p-3 text-green-800 ring-1 ring-green-200 ring-inset dark:bg-green-950/40 dark:text-green-300 dark:ring-green-900">
                    <SuccessMark />
                    <span className="font-heading text-base font-semibold">Tarefa concluída</span>
                  </div>
                )}
                <section className="flex flex-col gap-2">
                  {/* Quem está com o celular nesta tarefa (pedido do Rafael, 18/12): selo neutro, só com o texto. */}
                  <span className="flex w-fit items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                    {PERSONA_ACTOR[task.persona]}
                  </span>
                  <h3 className="font-heading text-base font-medium">{task.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {task.scenario} {task.ask}
                  </p>
                </section>
              </>
            ) : (
              <Empty className="p-0 py-2">
                <Thanks size="sm" />
              </Empty>
            )}

            {/* Dentro da mesma etapa, só os botões trocam (Começar → Próxima ou Play), com um fade curto. */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={actionsKey}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="mt-auto flex flex-col"
              >
                {/* "Ver fazendo": sempre visível (decisão do Rafael, 18/12), acima do Próxima, fora do Auto mode (que já tem o Play). */}
                {/* Versão celular: o principal fecha a folha e deixa o app à vista (antes de cumprir a tarefa). */}
                {task && !freeMode && taskStarted && !success && onClose && (
                  <Button className="mb-2 w-full" onClick={onClose}>
                    Ir para o app
                  </Button>
                )}
                {task && !freeMode && !demo && <WatchButton taskId={task.id} onStart={onStart} />}
                {actions}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
        {/* Versão celular: "Recomeçar" no pé da folha (no desktop ele fica fixo fora do celular). */}
        {footer && <RestartButton className="mt-4" />}
      </div>
    </AnimatedHeight>
  )
}

/**
 * "Ver fazendo": prepara o começo da tarefa, o dedo simulado faz o caminho de quem acerta e para no fim, sem encerrar
 * a tarefa (o card continua nela, com o Próxima). Enquanto roda, vira "Parar". Sempre visível, por decisão do Rafael
 * (18/12): com participante, quem modera pede para tentar antes de ver.
 */
/** Qual tarefa o "Ver fazendo" está rodando (fora do componente: o Começar troca os botões do card e remonta o botão). */
let watching: string | null = null
/** O "Parar" veio do Próxima/Encerrar/Recomeçar: não volta a tarefa ao começo (a etapa já mudou). */
let leaving = false

/**
 * Cancela o automático em curso ("Ver fazendo" ou Play) antes de mudar de etapa: a próxima espera do roteiro lança e
 * ele para onde estiver, sem tocar em mais nada. Usado pelo Próxima tarefa, pelo Encerrar e pelo Recomeçar.
 */
export function cancelRun() {
  if (!isPlaying()) return
  leaving = true
  stopRun()
  hideFinger()
}

function WatchButton({ taskId, onStart }: { taskId: (typeof TASKS)[number]['id']; onStart?: () => void }) {
  const playing = usePlaying()
  const goHome = useGoHome()
  const mine = playing && watching === taskId
  const run = async () => {
    if (playing) return
    // Sempre do começo da tarefa: o mesmo estado de quem toca em Começar.
    store.finishIntro()
    store.startTask()
    goHome()
    onStart?.()
    resetStop()
    watching = taskId
    setPlaying(true)
    try {
      await sleep(600)
      await SCRIPTS[taskId]()
    } catch (e) {
      if (e instanceof Error && e.message === STOPPED) {
        // "Parar": a tarefa volta ao começo, como se ninguém tivesse mexido (pedido do Rafael, 18/12).
        if (!leaving) {
          store.startTask()
          goHome()
        }
      } else console.warn('[Ver fazendo]', e)
    } finally {
      hideFinger()
      resetStop()
      watching = null
      leaving = false
      setPlaying(false)
    }
  }
  return (
    <Button variant="outline" className="mb-2 w-full" onClick={mine ? stopRun : run} disabled={playing && !mine}>
      <HugeiconsIcon icon={mine ? StopIcon : PlayIcon} strokeWidth={1.8} data-icon="inline-start" />
      {mine ? 'Parar' : 'Ver fazendo'}
    </Button>
  )
}

/** "Recomeçar" no pé da folha de tarefas (versão celular), flat, depois que o teste começou. */
function RestartButton({ className }: { className?: string }) {
  const { taskIndex, taskStarted, freeMode } = useStore()
  const restart = useRestart()
  if (freeMode || (taskIndex === 0 && !taskStarted) || !TASKS[taskIndex]) return null
  return (
    <Button variant="ghost" className={cn('w-full font-normal text-muted-foreground', className)} onClick={restart}>
      Recomeçar
    </Button>
  )
}

/** Animação de troca: tempo parado em cada ícone, no celular (antes de recomeçar o loop) e da troca. */
const HOLD_MS = 900
const FACE_HOLD_MS = 1800

/**
 * Os ícones do teste no mesmo lugar, um virando o outro (apito, microfone, prancheta, bola, WhatsApp e o celular por último). Dá `rounds`
 * voltas (com uma pausa mais longa no celular entre elas) e para: no celular, ou, com `restOn="weight"`, troca uma última
 * vez para a bola. Com "reduzir movimento", mostra direto o ícone final.
 */
function IconCycle({ rounds = 1, restOn = 'relieved', className }: { rounds?: number; restOn?: 'relieved' | 'weight'; className?: string }) {
  const reduce = useReducedMotion()
  const size = CYCLE_ORDER.length
  // Passos: as voltas (size × rounds) e, se o fim for a bola, mais um.
  const final = size * rounds - 1 + (restOn === 'weight' ? 1 : 0)
  const [n, setN] = useState(reduce ? final : 0)
  useEffect(() => {
    if (n >= final) return
    const onFace = n % size === size - 1
    const t = window.setTimeout(() => setN(n + 1), onFace ? FACE_HOLD_MS : HOLD_MS)
    return () => window.clearTimeout(t)
  }, [n, final, size])
  const name = n >= size * rounds ? 'weight' : CYCLE_ORDER[n % size]
  // Troca seca com o mesmo pulo do logo da tela inicial (70% → 100%, -15° → 0°, mola com leve exagero).
  const [scope, animate] = useAnimate()
  useEffect(() => {
    if (reduce || n === 0 || !scope.current) return
    void animate(scope.current, { scale: [0.7, 1], rotate: [-15, 0] }, { type: 'spring', stiffness: 520, damping: 14, mass: 0.6 })
  }, [n, reduce, animate, scope])
  return (
    <span ref={scope} className={cn('relative block', className)}>
      <TestIcon name={name} className="size-full" />
    </span>
  )
}

/** Fim do teste: ícone, "Obrigado!" e a linha neutra (agradecimento pela sessão, não por acerto). No card, os ícones
 * passando até o celular; na versão de celular, só a bola parada. */
function Thanks({
  size = 'lg',
  description = 'Clique em Voltar ao início para o próximo teste.',
}: {
  size?: 'sm' | 'lg'
  description?: string
}) {
  void description
  void size
  // No card: os ícones passando até o celular e o agradecimento (o "Voltar ao início" fica no pé do card, nos botões).
  return (
    <EmptyHeader>
      <EmptyMedia variant="icon" className="size-12 rounded-full">
        <IconCycle className="size-6" />
      </EmptyMedia>
      <EmptyTitle>Obrigado!</EmptyTitle>
      <EmptyDescription>Todas as tarefas foram encerradas.</EmptyDescription>
    </EmptyHeader>
  )
}


/**
 * Celular bloqueado fora de uma tarefa (antes do "Começar", entre uma tarefa e outra e no fim): uma tela cheia do
 * próprio app (estado vazio, sobre a Início desfocada) que segura toque e rolagem; no fim, o "Obrigado!".
 * Respeita a área segura de cima (a barra de status continua). `bare` (versão celular): só o desfoque, sem texto, porque
 * a folha de tarefas já está aberta por cima dele.
 */
export function TaskLock({
  title = 'Leia a tarefa',
  description = 'Depois clique em Começar.',
  bare,
  className,
}: {
  title?: string
  description?: string
  bare?: boolean
  className?: string
}) {
  const { taskIndex, taskStarted, freeMode, introDone, run } = useStore()
  const { device } = useDevice()
  const restart = useRestart()
  const goHome = useGoHome()
  const done = !TASKS[taskIndex]
  const welcome = !introDone && taskIndex === 0
  return (
    <AnimatePresence>
      {!taskStarted && !freeMode && (
        <motion.div
          key={`lock-${run}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={cn(
            'absolute inset-x-0 bottom-0 z-[60] flex overflow-hidden text-foreground',
            welcome ? 'z-[61] bg-white' : done ? 'z-[61] bg-white' : 'bg-background/75 backdrop-blur-md',
            className,
          )}
          style={{ top: device ? device.safeTop : 'env(safe-area-inset-top, 0px)' }}
        >
          {welcome ? (
            // Tela inicial (ver StartScreen): o teste ou o tutorial, que leva ao modo livre.
            <StartScreen
              key={run}
              padBottom={device ? device.safeBottom + 16 : 'calc(env(safe-area-inset-bottom, 0px) + 16px)'}
              onTest={() => goHome('treinador')}
              onExplore={() => goHome('treinador')}
            />
          ) : done ? (
            <EndScreen onRestart={restart} onTour={() => goHome('treinador')} padBottom={device ? device.safeBottom + 16 : 'calc(env(safe-area-inset-bottom, 0px) + 16px)'} />
          ) : (
          <Empty className="p-8">
            {bare ? null : (
              <EmptyHeader>
                {/* No começo do teste, os ícones passando (5 voltas, depois para na bola); entre uma tarefa e outra, a bola parada. */}
                <EmptyMedia variant="icon" className="size-14 rounded-full">
                  {taskIndex === 0 ? <IconCycle rounds={5} restOn="weight" className="size-7" /> : <TestIcon name="weight" className="size-7" />}
                </EmptyMedia>
                <EmptyTitle>{introDone ? title : 'Boas-vindas'}</EmptyTitle>
                <EmptyDescription>{introDone ? description : 'Leia a introdução no card ao lado.'}</EmptyDescription>
              </EmptyHeader>
            )}
          </Empty>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
