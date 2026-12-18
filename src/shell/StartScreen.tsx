import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react'
import { LOGO_SEQUENCE, LogoIcon } from '@/app/components/ginga-ball'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CLUBS, PRODUCT_NAME } from '@/app/data'
import { chooseClub, currentHomeClubId } from '@/app/club'
import { ClubCrest } from '@/app/components/club-crest'
import { store } from '@/app/store'
import { startTour } from './Tour'

/** Cores do Ginga (só dentro do celular): verde de ação e amarelo da bola. */
const GREEN = '#1E6B45'
const YELLOW = '#F2C230'

/** O ícone do logo troca de uma vez, sem fade (pedido do Rafael), a cada 900 ms, com um pulo curto ao entrar. Com "reduzir movimento", fica na bola. */
function CyclingLogo() {
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)
  // 5 voltas completas e para na bola (pedido do Rafael). O Recomeçar remonta a tela inicial e as voltas recomeçam.
  const last = LOGO_SEQUENCE.length * 5
  useEffect(() => {
    if (reduce || n >= last) return
    const t = window.setTimeout(() => setN(n + 1), 900)
    return () => window.clearTimeout(t)
  }, [reduce, n, last])
  const name = reduce ? 'bola' : LOGO_SEQUENCE[n % LOGO_SEQUENCE.length]
  // Troca seca, mas o ícone novo entra com um pulo e um giro (70% → 100% e -15° → 0°, mola com leve exagero, ~0,3 s).
  // Com useAnimate, e não com `key` + `initial`: o AnimatePresence da tela inicial (initial={false}) desligava a entrada.
  const [scope, animate] = useAnimate()
  useEffect(() => {
    if (reduce || n === 0 || !scope.current) return
    void animate(scope.current, { scale: [0.7, 1], rotate: [-15, 0] }, { type: 'spring', stiffness: 520, damping: 14, mass: 0.6 })
  }, [n, reduce, animate, scope])
  return (
    <span ref={scope} className="flex size-full items-center justify-center">
      <LogoIcon name={name} className={name === 'bola' ? 'size-[70%]' : 'size-[64%]'} />
    </span>
  )
}

/** Marca do Ginga: a bola amarela num círculo verde. */
export function GingaMark({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center justify-center rounded-full', className)} style={{ backgroundColor: GREEN, color: YELLOW }} aria-hidden>
      <CyclingLogo />
    </span>
  )
}

/**
 * Fim das tarefas, dentro do celular, no mesmo desenho da tela inicial (pedido do Rafael, 18/12): o logo com os ícones
 * trocando até a bola, "Obrigado!" no tamanho do nome do produto, a frase embaixo e o "Voltar ao início" na largura
 * toda, como o botão principal da tela inicial.
 */
export function EndScreen({ onRestart, onTour, padBottom }: { onRestart: () => void; onTour: () => void; padBottom: number | string }) {
  return (
    <div className="flex w-full flex-col gap-4 px-6 pt-6" style={{ paddingBottom: padBottom }}>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
        <GingaMark className="size-16" />
        <h1 className="font-heading text-2xl font-bold">Obrigado!</h1>
        <p className="text-[15px] text-neutral-600">Todas as tarefas foram encerradas.</p>
      </div>
      {/* Depois das tarefas o tour já não atrapalha o teste: ele vira a ação principal (pedido do Rafael, 18/12). */}
      <div className="flex flex-col gap-2">
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            store.enterFreeMode()
            onTour()
            startTour()
          }}
        >
          Fazer um tour pelo app
        </Button>
        <div className="flex items-center gap-3 py-1 text-sm text-neutral-500" aria-hidden>
          <span className="h-px flex-1 bg-neutral-200" />
          ou
          <span className="h-px flex-1 bg-neutral-200" />
        </div>
        <Button size="lg" variant="secondary" className="w-full" onClick={onRestart}>
          Voltar ao início
        </Button>
      </div>
    </div>
  )
}

/** Escolha do clube (white label): os três clubes fictícios, um por linha; o escolhido fica na cor dele. */
function ClubPicker({ value, onChange, missing }: { value: string | null; onChange: (id: string) => void; missing: boolean }) {
  return (
    <div role="radiogroup" aria-label="Clube" className="flex w-full flex-col gap-2">
      <span className={cn('text-left text-sm font-medium', missing && 'text-red-600')}>Escolha o clube</span>
      {CLUBS.map((c) => {
        const on = c.id === value
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(c.id)}
            className={cn(
              'flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-[15px] font-medium transition-colors',
              !on && (missing ? 'border-red-400' : 'border-border'),
            )}
            style={on ? { borderColor: c.color, backgroundColor: c.palette['50'], color: c.palette['950'] } : undefined}
          >
            <ClubCrest club={c} size={28} />
            <span className="flex-1">{c.name}</span>
            <span
              className={cn('flex size-5 items-center justify-center rounded-full border-2 transition-colors', !on && 'border-border')}
              style={on ? { borderColor: c.color } : undefined}
            >
              {on && <span className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} />}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Tela inicial, dentro do celular (sem card no canvas): a marca, o nome do produto, uma frase, a escolha do clube e
 * dois caminhos. "Fazer tarefas sugeridas" abre as tarefas (o card só existe no teste). "Fazer um tour pelo app" abre o modo livre com
 * o tour guiado (ver Tour.tsx). O tour não vem antes do teste, porque mostraria o caminho das tarefas.
 * `onTest` e `onExplore`: a casca leva o app ao começo (o card ou a folha abrem só no teste).
 */
export function StartScreen({ onTest, onExplore, padBottom }: { onTest: () => void; onExplore: () => void; padBottom: number | string }) {
  // O clube guardado de uma visita anterior já vem marcado (pedido do Rafael, 18/12).
  const [pick, setPick] = useState<string | null>(() => currentHomeClubId())
  const [tried, setTried] = useState(false)
  const picked = CLUBS.find((c) => c.id === pick)

  // Os dois caminhos pedem o clube antes (é a marca do site e da conta do WhatsApp).
  const go = (then: () => void) => {
    if (!pick) return setTried(true)
    chooseClub(pick)
    then()
  }

  return (
    <div className="flex w-full flex-col" style={{ paddingBottom: padBottom }}>
      <AnimatePresence mode="wait" initial={false}>
        {
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex min-h-0 flex-1 flex-col gap-4 px-6 pt-6"
          >
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-8 overflow-y-auto">
              <div className="flex flex-col items-center gap-3 text-center">
                <GingaMark className="size-16" />
                <h1 className="font-heading text-2xl font-bold">{PRODUCT_NAME}</h1>
                <p className="text-[15px] text-neutral-600">Treinador, clube e família juntos</p>
              </div>
              <ClubPicker
                value={pick}
                onChange={(id) => {
                  setPick(id)
                  setTried(false)
                }}
                missing={tried && !pick}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Button
                size="lg"
                className="w-full transition-colors"
                style={picked ? { backgroundColor: picked.color, color: '#FFFFFF' } : undefined}
                onClick={() =>
                  go(() => {
                    store.exitFreeMode()
                    onTest()
                  })
                }
              >
                Fazer tarefas sugeridas
              </Button>
              {/* "ou" entre os dois caminhos (pedido do Rafael, 18/12). */}
              <div className="flex items-center gap-3 py-1 text-sm text-neutral-500" aria-hidden>
                <span className="h-px flex-1 bg-neutral-200" />
                ou
                <span className="h-px flex-1 bg-neutral-200" />
              </div>
              <Button
                size="lg"
                variant="secondary"
                className="w-full"
                onClick={() =>
                  go(() => {
                    store.enterFreeMode()
                    onExplore()
                    startTour()
                  })
                }
              >
                Fazer um tour pelo app
              </Button>
              {tried && !pick && <p className="text-center text-sm font-medium text-red-600">Escolha um clube para continuar</p>}
            </div>
          </motion.div>
        }
      </AnimatePresence>
    </div>
  )
}
