import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, Loading03Icon, PlayIcon, RefreshIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { useDevice } from '@/core/device'
import { cn } from '@/lib/utils'
import { PERSONA_HOME, PERSONA_LABEL, TASKS, type Persona } from '@/app/data'
import { store, useStore, type TaskStatus } from '@/app/store'
import { CYCLE_ORDER, TestIcon } from './test-icons'
import { setPlaying, useDemo, usePlaying } from './autoplay/demo'
import { hideFinger, sleep } from './autoplay/person'
import { SCRIPTS } from './autoplay/scripts'

/** Leva o app à tela de partida de quem está com o celular na tarefa da vez (ou na do perfil pedido), sem animação. */
function useGoHome() {
  const navigate = useNavigate()
  return (persona?: Persona) => {
    const p = persona ?? TASKS[store.get().taskIndex]?.persona ?? 'treinador'
    // Aviso da tarefa anterior (ex.: "Avaliação enviada") não aparece na próxima.
    toast.dismiss()
    navigate(PERSONA_HOME[p], { state: { transition: 'none' } })
  }
}

/** O card não tem mais a introdução: já abre na tarefa 1. As boas-vindas ficam só dentro do celular (TaskLock). */
function useIntro() {
  return false
}

/** Texto de boas-vindas do teste: no card (introdução) e dentro do celular (tela de boas-vindas). */
function IntroText() {
  return (
    <>
      Este é um protótipo do Ginga IA, com um clube e atletas fictícios, feito só para este teste. São {TASKS.length}{' '}
      tarefas rápidas, uma de cada vez: nas três primeiras você é o treinador, depois a coordenação e, por último, a mãe
      de um atleta. Não tem resposta certa: quem está sendo avaliado é o protótipo, não você. Enquanto faz, fale em voz
      alta o que está pensando.
    </>
  )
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
 * "Começar", que leva o app ao estado inicial da tarefa. Durante: o mesmo texto (é o texto da tarefa), com "Pular" e
 * "Terminei", que pedem confirmação no próprio botão. Encerrar passa para a próxima (fade + leve deslize). Sem
 * parabéns nem acerto: o critério de sucesso fica com quem modera, e o status de cada uma fica guardado no store.
 */
export function TasksList({ onStart, allowDemo }: { onStart?: () => void; allowDemo?: boolean }) {
  const { taskIndex, taskStarted, freeMode } = useStore()
  const demo = useDemo() && !!allowDemo
  const playing = usePlaying()
  const [playError, setPlayError] = useState<{ id: string; run: number; msg: string } | null>(null)
  const { run } = useStore()
  const goHome = useGoHome()
  const reduce = useReducedMotion()
  const task = TASKS[taskIndex]
  // No fim, o card mantém a altura da última tarefa (o "Recomeçar" fica no lugar dos botões, nada pula).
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

  // Modo automático ("Auto mode"): o celular faz a tarefa sozinho e, no fim, ela é encerrada como no Terminei. Faltou algo na tela,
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
      setPlayError({ id: task.id, run, msg: e instanceof Error ? e.message : '' })
    } finally {
      hideFinger()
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
    // Modo livre: trocar de perfil (quem está com o celular) e o botão que leva para a tarefa 1 (app zerado).
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {(Object.keys(PERSONA_HOME) as Persona[]).map((p) => (
          <Button key={p} variant="outline" className="justify-start" onClick={() => goHome(p)}>
            {PERSONA_LABEL[p]}
          </Button>
        ))}
      </div>
      <Button
        onClick={() => {
          store.exitFreeMode()
          goHome()
        }}
      >
        Ir para as tarefas
      </Button>
    </div>
  ) : !task ? (
    // Fim: o "Recomeçar" vira o botão principal, com a largura toda, no lugar dos botões da tarefa.
    <Button
      className="w-full"
      onClick={() => {
        store.reset()
        goHome()
      }}
    >
      <HugeiconsIcon icon={RefreshIcon} strokeWidth={2} data-icon="inline-start" />
      Recomeçar
    </Button>
  ) : taskStarted && demo ? (
    <div className="flex flex-col gap-2">
      {/* Auto mode: Pular (sem confirmação, quem apresenta sabe o que faz; do tamanho do texto) e Play, com o resto. */}
      <div className="flex gap-2">
        <Button variant="outline" className="shrink-0" disabled={playing} onClick={() => store.endTask('pulada')}>
          Pular
        </Button>
        <Button className="flex-1" disabled={playing} aria-busy={playing} onClick={play}>
          {playing ? (
            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" data-icon="inline-start" />
          ) : (
            <HugeiconsIcon icon={PlayIcon} strokeWidth={2} data-icon="inline-start" />
          )}
          Play
        </Button>
      </div>
      {/* Aviso só da tarefa (e da rodada do teste) em que o Play parou. */}
      {playError && playError.id === task.id && playError.run === run && (
        <p className="text-sm text-destructive">{playError.msg} O Play parou.</p>
      )}
    </div>
  ) : taskStarted ? (
    <EndButtons key={task.id} />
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
    // A altura anima entre as etapas (AnimatedHeight). No fim, o card mantém a altura da última tarefa e o "Recomeçar"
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
            {intro ? (
              <section className="flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">
                  <IntroText />
                </p>
              </section>
            ) : freeMode ? (
              // O título do card já diz "Modo livre".
              <p className="text-sm text-muted-foreground">
                Explore o protótipo à vontade, sem tarefa. Escolha quem está com o celular. Quando quiser fazer o teste, vá
                para as tarefas.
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
                <section className="flex flex-col gap-2">
                  <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{PERSONA_LABEL[task.persona]}</span>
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

            {/* Dentro da mesma etapa, só os botões trocam (Começar → Pular / Terminei ou Play), com um fade curto. */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={actionsKey}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="mt-auto flex flex-col"
              >
                {actions}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>
    </AnimatedHeight>
  )
}

/** "Recomeçar" (para o próximo participante): pequeno, no canto do card, só depois que o teste começou (ou no modo
 * livre); no fim, vira o botão principal no pé do card. */
export function RestartButton({ className }: { className?: string }) {
  const { taskIndex, taskStarted, freeMode } = useStore()
  const goHome = useGoHome()
  // No modo livre não aparece: o card já tem "Ir para as tarefas".
  if (freeMode || (taskIndex === 0 && !taskStarted) || !TASKS[taskIndex]) return null
  return (
    <Button
      variant="ghost"
      size="xs"
      className={cn('text-muted-foreground', className)}
      onClick={() => {
        store.reset()
        goHome()
      }}
    >
      <HugeiconsIcon icon={RefreshIcon} strokeWidth={2} data-icon="inline-start" />
      Recomeçar
    </Button>
  )
}

/** Tempo do "carregando" antes de o botão virar a confirmação. */
const ARMING_MS = 350

/**
 * "Pular" e "Terminei" com confirmação no próprio botão: o tocado mostra um carregando curto, cresce (mantendo o lado e o
 * estilo de origem) e vira "Confirmar" / "Confirmar pular"; o outro encolhe num X (cancelar). Toques durante o carregando
 * não valem (um toque duplo não confirma sem querer). Esc cancela. Com "reduzir movimento": sem carregando nem animação.
 */
function EndButtons() {
  const reduce = useReducedMotion()
  const [chosen, setChosen] = useState<TaskStatus | null>(null)
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!chosen || armed) return
    const t = window.setTimeout(() => setArmed(true), reduce ? 0 : ARMING_MS)
    return () => window.clearTimeout(t)
  }, [chosen, armed, reduce])
  const cancel = () => {
    setChosen(null)
    setArmed(false)
  }

  const slot = (status: TaskStatus, label: string, confirmLabel: string, variant: 'outline' | 'default') => {
    const isChosen = chosen === status
    const isOther = chosen !== null && !isChosen
    const text = isChosen ? (armed ? confirmLabel : null) : label
    return (
      // A largura anima pelo flex-grow (CSS): os dois começam iguais; o escolhido cresce e o outro fica com 40 (o X).
      <div
        className="min-w-0 basis-10 transition-[flex-grow] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        style={{ flexGrow: isOther ? 0 : 1 }}
      >
        {isOther ? (
          <Button variant="outline" size="icon-lg" className="w-full" aria-label="Cancelar" onClick={cancel}>
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
          </Button>
        ) : (
          <Button
            variant={variant}
            className="w-full overflow-hidden"
            aria-busy={isChosen && !armed}
            onClick={() => (isChosen ? armed && store.endTask(status) : setChosen(status))}
          >
            {/* Troca do rótulo com um fade curto, sem mudar a altura do botão. */}
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={text ?? 'loading'}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-1.5"
              >
                {text === null ? (
                  <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" aria-label="Carregando" />
                ) : (
                  <>
                    {isChosen && <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} />}
                    {text}
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="flex gap-2" onKeyDown={(e) => e.key === 'Escape' && chosen && cancel()}>
      {slot('pulada', 'Pular', 'Confirmar pular', 'outline')}
      {slot('feita', 'Terminei', 'Confirmar', 'default')}
    </div>
  )
}

/** Animação de troca: tempo parado em cada ícone, no rosto (antes de recomeçar o loop) e da troca. */
const HOLD_MS = 900
const FACE_HOLD_MS = 1800
const SWAP_S = 0.35

/**
 * Os ícones do teste no mesmo lugar, um virando o outro (apito, microfone, prancheta, bola e o rosto por último). Dá `rounds`
 * voltas (com uma pausa mais longa no rosto entre elas) e para: no rosto, ou, com `restOn="weight"`, troca uma última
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
  return (
    <span className={cn('relative block', className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={n}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 0.6, y: 6, filter: 'blur(4px)' }}
          animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.6, y: -6, filter: 'blur(4px)' }}
          transition={{ duration: SWAP_S, ease: 'easeOut' }}
        >
          <TestIcon name={name} className="size-full" />
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/** Fim do teste: ícone, "Obrigado!" e a linha neutra (agradecimento pela sessão, não por acerto). No card, os ícones
 * passando até o rosto; no celular, só a bola parada. */
function Thanks({
  size = 'lg',
  description = 'Clique em Recomeçar para o próximo teste.',
}: {
  size?: 'sm' | 'lg'
  description?: string
}) {
  if (size === 'lg')
    // Dentro do celular: a bola parada e a instrução, no mesmo formato da tela de espera.
    return (
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-14 rounded-2xl">
          <TestIcon name="weight" className="size-7" />
        </EmptyMedia>
        <EmptyTitle>Você terminou</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    )
  // No card: os ícones passando até o rosto e o agradecimento (o "Recomeçar" fica no pé do card, nos botões).
  return (
    <EmptyHeader>
      <EmptyMedia variant="icon" className="size-12 rounded-2xl">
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
  const goHome = useGoHome()
  const done = !TASKS[taskIndex]
  // Boas-vindas dentro do celular (só no simulador): fundo branco, sem desfoque, com o texto e "Ver protótipo", que
  // abre o app no modo livre. As tarefas ficam no card, fechado até a pessoa abrir.
  const welcome = !bare && !introDone && taskIndex === 0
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
            welcome ? 'bg-white' : 'bg-background/75 backdrop-blur-md',
            className,
          )}
          style={{ top: device ? device.safeTop : 'env(safe-area-inset-top, 0px)' }}
        >
          <Empty className="p-8">
            {bare ? null : welcome ? (
              <>
                <EmptyHeader>
                  <EmptyMedia variant="icon" className="size-14 rounded-2xl">
                    <IconCycle rounds={5} restOn="weight" className="size-7" />
                  </EmptyMedia>
                  <EmptyTitle>Boas-vindas</EmptyTitle>
                  <EmptyDescription>
                    <IntroText />
                  </EmptyDescription>
                </EmptyHeader>
                <Button
                  size="lg"
                  className="w-full max-w-xs"
                  onClick={() => {
                    store.enterFreeMode()
                    goHome()
                  }}
                >
                  Ver protótipo
                </Button>
              </>
            ) : done ? (
              <Thanks />
            ) : (
              <EmptyHeader>
                {/* No começo do teste, os ícones passando (5 voltas, depois para na bola); entre uma tarefa e outra, a bola parada. */}
                <EmptyMedia variant="icon" className="size-14 rounded-2xl">
                  {taskIndex === 0 ? <IconCycle rounds={5} restOn="weight" className="size-7" /> : <TestIcon name="weight" className="size-7" />}
                </EmptyMedia>
                <EmptyTitle>{introDone ? title : 'Boas-vindas'}</EmptyTitle>
                <EmptyDescription>{introDone ? description : 'Leia a introdução no card ao lado.'}</EmptyDescription>
              </EmptyHeader>
            )}
          </Empty>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
