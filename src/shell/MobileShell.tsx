import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useStore } from '@/app/store'
import { TASKS } from '@/app/data'
import { DeviceProvider } from '@/core/device'
import { AppViewport } from '@/app/AppViewport'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { TaskLock, TasksList, TasksTitle, useAutoStart, useTaskSuccess } from './TasksPanel'
import { setFavicon } from './favicon'
import { TourOverlay, useTourActive } from './Tour'

/** Quanto tempo a dica "toque com dois dedos" fica na tela depois do Começar. */
const HINT_MS = 3500

/**
 * Versão celular: o app na tela inteira, sem moldura, barra de status, indicador de gestos nem teclado simulado (quem
 * desenha isso é o próprio sistema). As tarefas do teste ficam num bottom sheet:
 * - fora de uma tarefa (antes do "Começar", entre uma e outra, no fim), ele fica aberto e não fecha, sobre o app
 *   desfocado: é só ler e tocar em Começar;
 * - durante a tarefa, ele some (nada na tela além do app, como no espelhamento do Figma) e volta com um toque de dois
 *   dedos, com o texto da tarefa e Próxima. Ao começar cada tarefa, uma dica curta lembra o gesto.
 */
export function MobileShell() {
  // Sem painel aqui: o favicon segue o tema escolhido no desktop (escuro por padrão).
  useEffect(() => {
    let dark = true
    try {
      dark = localStorage.getItem('gingaia:panel-theme') !== 'light'
    } catch {
      /* sem storage: fica o escuro */
    }
    setFavicon(dark)
  }, [])
  const { taskStarted, taskIndex, freeMode, introDone, run } = useStore()
  // Tela inicial (dentro do app, ver StartScreen): sem folha. Durante uma tarefa ou no modo livre, a folha some e o
  // app fica inteiro; fora disso, no teste, ela fica aberta.
  const welcome = !introDone && taskIndex === 0
  const inApp = taskStarted || freeMode
  const reduce = useReducedMotion()
  // `expanded`: a folha foi aberta com dois dedos durante a tarefa. Fora dela, a folha fica aberta de qualquer jeito.
  const [expanded, setExpanded] = useState(false)
  useAutoStart()
  // Sem "Começar", cada tarefa nova abre a folha com o texto dela; a pessoa fecha e faz.
  const taskKey = `${run}-${taskIndex}-${freeMode}`
  const [shownTask, setShownTask] = useState(taskKey)
  if (shownTask !== taskKey) {
    setShownTask(taskKey)
    if (introDone && !freeMode) setExpanded(true)
  }
  // Tarefa cumprida: a folha abre sozinha com o "Tarefa concluída" e o Próxima.
  const success = useTaskSuccess()
  const [sawSuccess, setSawSuccess] = useState(success)
  if (sawSuccess !== success) {
    setSawSuccess(success)
    if (success) setExpanded(true)
  }
  // No fim das tarefas a folha não abre: o agradecimento fica na tela.
  const done = introDone && !freeMode && !TASKS[taskIndex]
  const open = !welcome && !done && (!inApp || expanded)

  // Toque com dois dedos em qualquer lugar da tela, durante a tarefa: abre a folha. Na captura, antes do app, e sem
  // deixar o toque chegar nele (nem virar zoom de pinça).
  useEffect(() => {
    if (!inApp || expanded) return
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length < 2) return
      e.preventDefault()
      e.stopPropagation()
      setExpanded(true)
    }
    document.addEventListener('touchstart', onTouch, { capture: true, passive: false })
    return () => document.removeEventListener('touchstart', onTouch, { capture: true })
  }, [inApp, expanded])

  // A dica aparece a cada Começar e some sozinha (ou quando a pessoa usa o gesto).
  // `hintSeen`: a tarefa (desta rodada) cuja dica já saiu da tela.
  const hintKey = `${run}-${freeMode ? 'livre' : taskIndex}`
  const [hintSeen, setHintSeen] = useState<string | null>(null)
  useEffect(() => {
    if (!inApp) return
    const t = window.setTimeout(() => setHintSeen(hintKey), HINT_MS)
    return () => window.clearTimeout(t)
  }, [inApp, hintKey])
  const touring = useTourActive()
  const showHint = inApp && !expanded && !touring && hintSeen !== hintKey

  return (
    <DeviceProvider device={null}>
      <div className="relative h-dvh overflow-clip">
        <AppViewport />
        {/* Tela inicial ou, no teste, só o desfoque (abaixo da folha, z-40), que segura o app enquanto a pessoa lê a tarefa. */}
        <TaskLock bare className="z-40" />
        <TourOverlay />
        <AnimatePresence>
          {showHint && (
            <motion.div
              key={`hint-${hintKey}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              role="status"
              className="pointer-events-none absolute inset-x-0 z-40 flex justify-center px-4"
              style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
            >
              <span className="rounded-full bg-foreground/85 px-3.5 py-2 text-xs font-medium text-background shadow-lg backdrop-blur">
                {freeMode ? 'Para recomeçar, toque com dois dedos na tela' : 'Para ver a tarefa, toque com dois dedos na tela'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <Drawer
          open={open}
          // Fora de uma tarefa a folha não fecha (nem arrastando para baixo); durante, fecha e o app volta inteiro.
          onOpenChange={(next) => {
            if (inApp) setExpanded(next)
          }}
        >
          <DrawerContent>
            <DrawerHeader className="flex-row items-center justify-between text-left">
              <DrawerTitle className="text-lg"><TasksTitle /></DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-auto px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <TasksList footer onStart={() => setExpanded(false)} />
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </DeviceProvider>
  )
}
