import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useDragControls, useMotionValue } from 'motion/react'
import { flushSync } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, CheckListIcon, DragDropVerticalIcon, ReloadIcon, MinusSignIcon, Moon02Icon, PlusSignIcon, Sun03Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { DEVICE_MODELS, DeviceProvider, deviceModel } from '@/core/device'
import { AppViewport } from '@/app/AppViewport'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { ConfettiEgg } from './ConfettiEgg'
import { TourOverlay } from './Tour'
import { setFavicon } from './favicon'
import { Finger } from './autoplay/Finger'
import { useDemo } from './autoplay/demo'
import { DeviceFrame } from './DeviceFrame'
import { OsIcon } from './OsIcon'
import { useKeepAppFocus } from './keep-app-focus'
import { TaskLock, TasksList, TasksTitle, useAutoStart, useGoHome, useRestart } from './TasksPanel'
import { useStore } from '@/app/store'
import { chooseClub, useClub } from '@/app/club'
import { CLUBS, TASKS } from '@/app/data'
import { ClubCrest } from '@/app/components/club-crest'

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* sem storage: vale só nesta aba */
  }
}

/** Respiro entre o card de tarefas arrastado e as bordas da tela (o mesmo dos outros elementos flutuantes, 16). */
const EDGE = 16

/** Zoom do celular, por cima do tamanho que cabe na tela: só para aumentar, até 150%. */
const ZOOM_STEPS = [1, 1.25, 1.5]

/**
 * Versão desktop: o celular na moldura, no meio do canvas. Em cima à direita, o aparelho (iPhone 18 Pro ou Galaxy S25, em
 * abas com o logo do sistema) e o tema do painel (escuro por padrão); embaixo à direita, o zoom; à esquerda, o card
 * com as tarefas do teste.
 */
export function Simulator() {
  useKeepAppFocus()
  useAutoStart()
  const goHome = useGoHome()
  const restart = useRestart()
  const club = useClub()
  // Fora do celular, um lugar só: o card de tarefas existe só no teste; no modo livre, só o clube (a trilha é a do
  // treinador); o "Recomeçar" sempre, em cima à direita.
  const { introDone, freeMode, run, taskIndex } = useStore()
  const inTest = introDone && !freeMode
  const demo = useDemo()
  const rootRef = useRef<HTMLDivElement>(null)
  // Área onde o card pode ir: a tela menos 16 de respiro em volta (o mesmo dos outros elementos flutuantes).
  const boundsRef = useRef<HTMLDivElement>(null)
  // Card de tarefas arrastável: a posição (deslocamento a partir do canto de cima à esquerda) fica salva; ao mudar o
  // tamanho da janela, volta para dentro se tiver ficado de fora. O "Voltar ao início" não mexe nela.
  const dragControls = useDragControls()
  const cardRef = useRef<HTMLDivElement>(null)
  const [savedPos] = useState(() => {
    try {
      const p = JSON.parse(read('gingaia:tasks-card-pos') ?? 'null') as { x: number; y: number } | null
      return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : { x: 0, y: 0 }
    } catch {
      return { x: 0, y: 0 }
    }
  })
  // O card de tarefas começa fechado: só aparece quando a pessoa toca em "Tarefas do teste" (e fecha no X).
  const [tasksOpen, setTasksOpen] = useState(inTest)
  // Ao entrar no teste ("Fazer tarefas sugeridas" ou ?demo=1), o card abre na tarefa 1.
  const [openedRun, setOpenedRun] = useState<number | null>(inTest ? run : null)
  if (inTest && openedRun !== run) {
    setOpenedRun(run)
    setTasksOpen(true)
  }
  // No fim das tarefas o card some: o agradecimento e o "Voltar ao início" ficam dentro do celular.
  const testDone = inTest && !TASKS[taskIndex]
  const cardShown = inTest && tasksOpen && !testDone
  const cardX = useMotionValue(savedPos.x)
  const cardY = useMotionValue(savedPos.y)
  const saveCardPos = () => write('gingaia:tasks-card-pos', JSON.stringify({ x: cardX.get(), y: cardY.get() }))
  useEffect(() => {
    const keepInside = () => {
      const el = cardRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const m = EDGE
      const dx = Math.min(0, window.innerWidth - m - r.right) - Math.min(0, r.left - m)
      const dy = Math.min(0, window.innerHeight - m - r.bottom) - Math.min(0, r.top - m)
      if (!dx && !dy) return
      cardX.set(cardX.get() + dx)
      cardY.set(cardY.get() + dy)
      saveCardPos()
    }
    keepInside()
    window.addEventListener('resize', keepInside)
    return () => window.removeEventListener('resize', keepInside)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [deviceId, setDeviceId] = useState(() => deviceModel(read('gingaia:device')).id)
  const device = deviceModel(deviceId)
  // Zoom: por padrão, o passo que mais se aproxima de preencher o canvas sem passar dele (com a janela grande, o
  // celular cresce para 125% ou 150%). Escolhido nos botões, fica salvo; o botão do meio volta para o automático.
  const [room, setRoom] = useState(1)
  const [chosenZoom, setChosenZoom] = useState<number | null>(() => {
    const z = Number(read('gingaia:zoom-choice'))
    return ZOOM_STEPS.includes(z) ? z : null
  })
  const autoZoom = ZOOM_STEPS.filter((s) => s <= Math.max(1, room) + 0.001).at(-1) ?? 1
  const zoom = chosenZoom ?? autoZoom

  const pickDevice = (id: string) => {
    setDeviceId(id)
    write('gingaia:device', id)
  }
  const pickZoom = (z: number | null) => {
    setChosenZoom(z)
    write('gingaia:zoom-choice', z === null ? '' : String(z))
  }
  const i = ZOOM_STEPS.indexOf(zoom)

  // Modo escuro só do painel (fundo, tarefas, aparelho, zoom): o celular continua no tema dele. Começa escuro; o claro
  // fica salvo quando escolhido. A classe `dark` vai em cada peça do painel, não na raiz, para não escurecer o app.
  const [panelDark, setPanelDark] = useState(() => read('gingaia:panel-theme') !== 'light')
  // O favicon acompanha o tema do painel.
  useEffect(() => setFavicon(panelDark), [panelDark])
  // Troca com um fade cruzado (View Transitions API do navegador): sem ela, o painel mudava de cor de uma vez. Sem
  // suporte, ou com "reduzir movimento" ligado, troca direto.
  const setPanelTheme = (dark: boolean) => {
    if (dark === panelDark) return
    write('gingaia:panel-theme', dark ? 'dark' : 'light')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduce) return setPanelDark(dark)
    document.startViewTransition(() => flushSync(() => setPanelDark(dark)))
  }
  // `text-foreground` porque a cor do texto vem herdada já resolvida do <body>, que continua claro.
  const panel = panelDark ? 'dark text-foreground' : undefined

  return (
    <div ref={rootRef} className="relative h-dvh overflow-hidden">
      {/* Fundo do canvas, numa camada própria para seguir o tema do painel: neutral-200 no claro, `muted` no escuro. */}
      <div aria-hidden className={cn('absolute inset-0', panelDark ? 'bg-muted' : 'bg-neutral-200', panel)} />

      <div className="relative size-full">
        <DeviceProvider device={device}>
          {/* Sem `key` por aparelho: na troca, o app continua onde estava (tela, rolagem, bloqueio da tarefa), sem
              remontar. Remontar fazia o véu desfocado do bloqueio sumir e voltar com fade, e a tela piscava. */}
          <DeviceFrame device={device} zoom={zoom} dark={panelDark} onRoom={setRoom}>
            <AppViewport />
            {/* Fora de uma tarefa, a tela fica bloqueada (ver TaskLock). */}
            <TaskLock />
            {/* Tour do "Fazer um tour pelo app" (holofote e balão), abaixo do dedo simulado. */}
            <TourOverlay />
            {/* Dedo simulado do modo demonstração (Play das tarefas e tour). */}
            <Finger />
          </DeviceFrame>
        </DeviceProvider>
      </div>

      <div ref={boundsRef} aria-hidden className="pointer-events-none absolute inset-4" />

      {/* Card fechado (só no teste): o botão que abre as tarefas, no canto de cima à esquerda. */}
      <AnimatePresence initial={false}>
        {inTest && !testDone && !tasksOpen && (
          <motion.div
            key="open-tasks"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={cn('absolute top-4 left-4 z-10', panel)}
          >
            <Button variant="outline" size="lg" className="rounded-4xl bg-background" onClick={() => setTasksOpen(true)}>
              <HugeiconsIcon icon={CheckListIcon} strokeWidth={2} data-icon="inline-start" />
              Tarefas do teste
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modo livre (só a trilha do treinador): o clube (white label), em cima à esquerda. */}
      <AnimatePresence initial={false}>
        {freeMode && (
          <motion.div
            key="free"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={cn('absolute top-4 left-4 z-10 flex flex-col items-start gap-3', panel)}
          >
            <IconSegments
              label="Clube"
              value={club.id}
              onChange={(id) => {
                chooseClub(id)
                goHome('treinador')
              }}
              options={CLUBS.map((c) => ({ value: c.id, label: c.name, icon: <ClubCrest club={c} size={22} /> }))}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tarefas do teste, à esquerda, fechadas até a pessoa abrir. Dá para arrastar pelo puxador ao lado do
          título (só ele começa o arraste, para não atrapalhar os botões), sem sair da tela. "Voltar ao início" no
          rodapé, só depois que o teste começou. */}
      <motion.div
        ref={cardRef}
        style={{ x: cardX, y: cardY }}
        onDragEnd={saveCardPos}
        drag
        dragControls={dragControls}
        dragListener={false}
        dragMomentum={false}
        dragConstraints={boundsRef}
        dragElastic={0}
        initial={false}
        animate={cardShown ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        inert={!cardShown}
        aria-hidden={!cardShown}
        className={cn('absolute top-4 left-4 z-10 w-80 origin-top-left', !cardShown && 'pointer-events-none')}
      >
        {/* Modo automático ligado: uma linguetinha (20 de altura) pendurada no meio da borda de cima, para dentro do card (cabe no
            padding de cima, sem cobrir o título), na cor inversa do tema (branca no escuro), fora do layout dele. */}
        {/* Ao ligar, desce de trás da borda de cima (recortada nela) com uma mola curta; ao desligar, sobe e some. */}
        <div className={cn('absolute top-0 left-1/2 z-10 h-5 -translate-x-1/2 overflow-hidden', panel)}>
          <AnimatePresence initial={false}>
            {demo && (
              <motion.span
                key="auto"
                initial={{ y: '-100%' }}
                animate={{ y: 0 }}
                exit={{ y: '-100%' }}
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className="block rounded-b-md bg-foreground px-2.5 py-0.5 text-xs/4 font-medium whitespace-nowrap text-background"
              >
                Auto mode
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <Card className={panel}>
          {/* Título e o X na mesma linha, centralizados; o -mr compensa o padding do botão ghost, para o texto
              encostar na mesma borda do conteúdo. */}
          <CardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Arrastar as tarefas do teste"
                title="Arrastar"
                className="-ml-1.5 flex size-7 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:text-foreground active:cursor-grabbing"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <HugeiconsIcon icon={DragDropVerticalIcon} strokeWidth={2} className="size-5" />
              </button>
              <CardTitle><TasksTitle /></CardTitle>
            </div>
            <div className="-my-1 -mr-2.5 flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" aria-label="Fechar as tarefas" title="Fechar" className="text-muted-foreground" onClick={() => setTasksOpen(false)}>
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <TasksList allowDemo />
          </CardContent>
        </Card>
      </motion.div>

      {/* Zerar o protótipo, aparelho (abas só com o logo do sistema) e tema do painel (sol / lua), em cima à direita. */}
      <div className={cn('absolute top-4 right-4 z-10 flex items-center gap-4', panel)}>
        {/* Só depois que a pessoa entrou num caminho (tarefas, tour ou modo livre): na tela inicial não há o que recomeçar. */}
        {(introDone || freeMode) && <RestartButton
          panelClass={panel}
          onRestart={() => {
            // Como na primeira visita: esquece o clube, volta a conversa e as tarefas ao começo e abre a tela inicial.
            restart()
          }}
        />}
        <IconSegments
          label="Aparelho"
          value={device.id}
          onChange={pickDevice}
          options={DEVICE_MODELS.map((d) => ({
            value: d.id,
            label: d.label,
            icon: <OsIcon platform={d.platform} className="size-5" />,
          }))}
        />
        <IconSegments
          label="Tema do painel"
          value={panelDark ? 'dark' : 'light'}
          onChange={(v) => setPanelTheme(v === 'dark')}
          options={[
            // Escuro primeiro: é o padrão.
            { value: 'dark', label: 'Painel escuro', icon: <HugeiconsIcon icon={Moon02Icon} strokeWidth={2} className="size-5" /> },
            { value: 'light', label: 'Painel claro', icon: <HugeiconsIcon icon={Sun03Icon} strokeWidth={2} className="size-5" /> },
          ]}
        />
      </div>

      {/* Easter egg no canto de baixo à esquerda (mouse parado ali): botão de confete. */}
      <ConfettiEgg className={panel} show={testDone} />

      {/* Zoom, embaixo à direita. */}
      <div
        role="group"
        aria-label="Zoom do celular"
        className={cn('absolute right-4 bottom-4 z-10 flex items-center rounded-4xl border bg-background', panel)}
      >
        <Button variant="ghost" size="icon-lg" aria-label="Diminuir zoom" disabled={i <= 0} onClick={() => pickZoom(ZOOM_STEPS[i - 1])}>
          <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
        </Button>
        <Button variant="ghost" className="w-14 tabular-nums" title="Ajustar à tela" onClick={() => pickZoom(null)}>
          {Math.round(zoom * 100)}%
        </Button>
        <Button variant="ghost" size="icon-lg" aria-label="Aumentar zoom" disabled={i >= ZOOM_STEPS.length - 1} onClick={() => pickZoom(ZOOM_STEPS[i + 1])}>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} />
        </Button>
      </div>
    </div>
  )
}

/**
 * Segmentado só de ícones (aparelho, tema do painel): o trilho com 3 px de respiro e, por baixo do item ativo, um
 * "knob" em pílula (48 × 32) que desliza. Os itens têm a mesma largura do knob, para os ícones (20) nunca saírem do
 * lugar. No claro, o ativo é cinza neutral-600 com o ícone branco (no hover também); no escuro, um cinza claro sobre o
 * fundo. Todos os ícones com 20 px, num quadrado (viewBox 24 × 24), sem ajuste óptico.
 */
/** "Recomeçar": volta o protótipo à primeira visita, depois de confirmar (apaga o clube escolhido e o que foi feito). */
function RestartButton({ onRestart, panelClass }: { onRestart: () => void; panelClass?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" className="h-10 gap-1.5 rounded-full bg-background px-4 text-muted-foreground" />}>
        <HugeiconsIcon icon={ReloadIcon} strokeWidth={2} data-icon="inline-start" />
        Recomeçar
      </PopoverTrigger>
      <PopoverContent align="end" className={cn('w-72', panelClass)}>
        <PopoverHeader>
          <PopoverTitle>Recomeçar o protótipo?</PopoverTitle>
          <PopoverDescription>Volta para a tela inicial, como na primeira visita. O clube escolhido e o que foi feito nas tarefas são apagados.</PopoverDescription>
        </PopoverHeader>
        {/* Empilhados, na largura toda: Recomeçar em cima (principal), Cancelar embaixo (flat). */}
        <div className="flex flex-col gap-2">
          <Button
            className="w-full"
            onClick={() => {
              setOpen(false)
              onRestart()
            }}
          >
            Recomeçar
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function IconSegments({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string; icon: ReactNode }[]
}) {
  const active = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <Tabs value={value} onValueChange={(v) => onChange(String(v))}>
      <TabsList aria-label={label} className="relative h-auto border bg-background p-[3px]">
        <span
          aria-hidden
          className="absolute top-[3px] left-[3px] h-8 w-12 rounded-full bg-neutral-600 transition-transform duration-300 ease-out dark:bg-foreground/25"
          style={{ transform: `translateX(${active * 48}px)` }}
        />
        {options.map((o) => (
          <TabsTrigger
            key={o.value}
            value={o.value}
            aria-label={o.label}
            title={o.label}
            className="z-10 h-8 w-12 flex-none px-0 text-muted-foreground transition-colors duration-300 data-active:bg-transparent data-active:text-white hover:data-active:text-white dark:text-foreground/55 dark:hover:data-active:text-foreground dark:data-active:border-transparent dark:data-active:bg-transparent dark:data-active:text-foreground"
          >
            {o.icon}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
