import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import confetti from 'canvas-confetti'
import { HugeiconsIcon } from '@hugeicons/react'
import { PartyPopperIcon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/**
 * Easter egg (só no desktop): com o mouse perto da quina de baixo à esquerda, sai na diagonal um botão redondo
 * flutuante, só com o ícone de festa (no estilo do zoom e dos switches do painel). O clique solta confete do meio do
 * topo da tela (canvas-confetti). Só por graça. Com `show` (tela final das tarefas), fica à mostra sem o mouse.
 */
export function ConfettiEgg({ className, show }: { className?: string; show?: boolean }) {
  const [hover, setOpen] = useState(false)
  // Na tela final das tarefas ele sai sozinho; ao sair dela, volta para trás da quina (pedido do Rafael, 18/12).
  const open = hover || !!show
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const enter = () => {
    window.clearTimeout(timer.current)
    setOpen(true)
  }
  const leave = () => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(false), 300)
  }

  // Chuva de comemoração cobrindo toda a largura: um estouro grande do meio do topo e, por ~2,5 s, confetes caindo de
  // pontos aleatórios ao longo de todo o topo.
  const fire = () => {
    const base = { disableForReducedMotion: true, zIndex: 100, angle: 270, gravity: 0.9, ticks: 300 }
    confetti({ ...base, particleCount: 180, spread: 160, startVelocity: 45, origin: { x: 0.5, y: -0.1 } })
    const end = performance.now() + 2500
    const frame = () => {
      confetti({
        ...base,
        particleCount: 5,
        spread: 60 + Math.random() * 30,
        startVelocity: 20 + Math.random() * 10,
        origin: { x: Math.random(), y: -0.1 },
      })
      if (performance.now() < end) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }

  return (
    // Só a quina (96 × 96) e o botão, quando à mostra, recebem o mouse.
    <div className={cn('pointer-events-none absolute bottom-0 left-0 z-20 size-24', className)} onMouseEnter={enter} onMouseLeave={leave}>
      <div aria-hidden className="pointer-events-auto absolute bottom-0 left-0 size-24" />
      <motion.div
        initial={false}
        // Escondido além da quina, na diagonal; aparece a 24 das bordas.
        animate={open ? { x: 24, y: -24, rotate: 0 } : { x: -80, y: 80, rotate: -45 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        className={cn('absolute bottom-0 left-0', open && 'pointer-events-auto')}
      >
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Soltar confete"
          title="Soltar confete"
          tabIndex={open ? 0 : -1}
          className="size-14 bg-background shadow-lg"
          onClick={fire}
        >
          <HugeiconsIcon icon={PartyPopperIcon} strokeWidth={2} className="size-7" />
        </Button>
      </motion.div>
    </div>
  )
}
