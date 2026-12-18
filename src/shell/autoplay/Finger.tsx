import { AnimatePresence, motion } from 'motion/react'
import { useFinger } from './person'
import { usePlaying } from './demo'

/** Tamanho do dedo, em pontos do app (a ponta de um dedo na tela tem uns 44). */
const SIZE = 44

/**
 * Dedo simulado do Play (como o do demo-hub/app-vendas): um círculo por cima do celular, com uma onda a cada toque.
 * Aparece só no toque: surge perto do alvo, desliza curto até ele, toca e some. Posição em pontos do app, então acompanha o zoom da moldura. Com o Play
 * tocando, uma camada transparente segura o mouse da pessoa, para nada atrapalhar o roteiro.
 */
export function Finger() {
  const f = useFinger()
  const playing = usePlaying()
  const move = { duration: f.travel / 1000, ease: 'easeOut' as const }
  return (
    <>
      {/* Com o Play tocando, o celular não aceita o mouse e o cursor de toque (que segue o mouse) some. */}
      {playing && <div aria-hidden className="absolute inset-0 z-[64] cursor-not-allowed" />}
      {playing && <style>{'[data-touch-cursor] { display: none !important; }'}</style>}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[65] overflow-hidden">
        <motion.div
          className="absolute top-0 left-0"
          initial={false}
          animate={{ x: f.x - SIZE / 2, y: f.y - SIZE / 2, opacity: f.visible ? 1 : 0 }}
          transition={{ x: move, y: move, opacity: { duration: f.visible ? 0.12 : 0.2 } }}
          style={{ width: SIZE, height: SIZE }}
        >
          <AnimatePresence>
            {f.taps > 0 && (
              <motion.span
                key={f.taps}
                className="absolute inset-0 rounded-full border-2 border-white/80"
                initial={{ scale: 0.7, opacity: 0.7 }}
                animate={{ scale: 1.7, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              />
            )}
          </AnimatePresence>
          <motion.span
            className="absolute inset-0 rounded-full bg-neutral-900/30 shadow-[0_2px_10px_rgb(0_0_0/0.3)] ring-2 ring-white/85"
            animate={{ scale: f.down ? 0.82 : 1, backgroundColor: f.down ? 'rgb(23 23 23 / 0.45)' : 'rgb(23 23 23 / 0.3)' }}
            transition={{ duration: 0.08 }}
          />
        </motion.div>
      </div>
    </>
  )
}
