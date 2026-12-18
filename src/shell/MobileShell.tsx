import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '@/app/store'
import { TASKS } from '@/app/data'
import { DeviceProvider } from '@/core/device'
import { AppViewport } from '@/app/AppViewport'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { TaskLock, TasksList, TasksTitle, useAutoStart, useTaskSuccess } from './TasksPanel'
import { setFavicon } from './favicon'
import { TourOverlay, useTourActive } from './Tour'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'

/**
 * Versão celular: o app na tela inteira, sem moldura, barra de status, indicador de gestos nem teclado simulado (quem
 * desenha isso é o próprio sistema). As tarefas do teste ficam num bottom sheet:
 * - fora de uma tarefa (antes do "Começar", entre uma e outra, no fim), ele fica aberto e não fecha, sobre o app
 *   desfocado: é só ler e tocar em Começar;
 * - durante a tarefa, ele some e volta pela pílula fixa no rodapé ("Tarefa X de 5" ou "Menu") ou com um toque de
 *   dois dedos, com o texto da tarefa e Próxima.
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
  const touring = useTourActive()
  // Durante o tour a folha fica fechada: o balão do tour é o que está na frente.
  const open = !welcome && !done && !touring && (!inApp || expanded)
  const [wasTouring, setWasTouring] = useState(touring)
  if (wasTouring !== touring) {
    setWasTouring(touring)
    if (touring) setExpanded(false)
  }
  // Pílula fixa no rodapé (escolha do Rafael, 18/12): "Tarefa X de 5" no teste, "Menu" no modo livre; abre a folha.
  // Some na tela inicial, na final e durante o tour. O app ganha esse espaço embaixo, para a pílula não cobrir nada.
  const showPill = !welcome && !done && !touring && (freeMode || !!TASKS[taskIndex])
  const PILL_SPACE = 44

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


  return (
    <DeviceProvider device={null}>
      <div className="relative h-dvh overflow-clip">
        <AppViewport extraBottom={showPill ? PILL_SPACE : 0} />
        {/* Tela inicial ou, no teste, só o desfoque (abaixo da folha, z-40), que segura o app enquanto a pessoa lê a tarefa. */}
        <TaskLock bare className="z-40" />
        <TourOverlay />
        <AnimatePresence>
          {showPill && !open && (
            <motion.button
              key="pill"
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={() => setExpanded(true)}
              className="absolute left-1/2 z-40 -translate-x-1/2 rounded-full bg-neutral-950 px-4 py-2 text-sm font-medium whitespace-nowrap text-white shadow-lg"
              style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 6px)' }}
            >
              {freeMode ? 'Menu' : `Tarefa ${taskIndex + 1} de ${TASKS.length}`}
            </motion.button>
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
              {inApp && (
                <button
                  type="button"
                  aria-label="Fechar"
                  onClick={() => setExpanded(false)}
                  className="-mr-1 flex size-9 items-center justify-center rounded-full text-muted-foreground active:bg-muted"
                >
                  <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-5" />
                </button>
              )}
            </DrawerHeader>
            <div className="overflow-y-auto px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <TasksList footer onStart={() => setExpanded(false)} onClose={() => setExpanded(false)} />
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </DeviceProvider>
  )
}
