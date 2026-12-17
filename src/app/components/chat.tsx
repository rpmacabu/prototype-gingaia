import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Delete02Icon,
  FootballIcon,
  LinkSquare02Icon,
  Mic01Icon,
  MoreVerticalIcon,
  PlayIcon,
  SentIcon,
  Tick02Icon,
} from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { StatusBar } from '../system/status-bar'
import { useTextKeyboard } from '../system/keyboard'
import type { Msg } from '../store'

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Conversa de WhatsApp com o Ginga (conta comercial do clube), sem as cores do WhatsApp: o protótipo usa o tema neutro
 * do projeto. Cabeçalho, mensagens com separador de dia, "digitando..." e, se `onSend`, a caixa de mensagem com o
 * microfone (toque para gravar, toque em enviar para mandar).
 */
export function ChatScreen({
  title,
  subtitle,
  messages,
  typing,
  onPick,
  onSend,
}: {
  title: string
  subtitle: string
  messages: Msg[]
  typing: boolean
  onPick: (msgId: string, choice: string) => void
  onSend?: (kind: { audio: number } | { text: string }) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  // Sempre na última mensagem: ao abrir e a cada mensagem nova.
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages.length, typing])

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-muted">
      <StatusBar />
      <header className="z-10 flex shrink-0 items-center gap-2 border-b bg-background px-2 pb-2" style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}>
        <span className="flex size-10 items-center justify-center text-muted-foreground" aria-hidden>
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-6" />
        </span>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background" aria-hidden>
          <HugeiconsIcon icon={FootballIcon} strokeWidth={1.8} className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-base font-semibold">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{typing ? 'digitando...' : subtitle}</p>
        </div>
        <span className="flex size-10 items-center justify-center text-muted-foreground" aria-hidden>
          <HugeiconsIcon icon={MoreVerticalIcon} strokeWidth={2} className="size-5" />
        </span>
      </header>

      <div ref={scroller} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-3 py-3">
        {messages.map((msg) => (
          <Bubble key={msg.id} msg={msg} onPick={(c) => onPick(msg.id, c)} />
        ))}
        <AnimatePresence>
          {typing && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex w-fit gap-1 rounded-2xl rounded-tl-sm bg-background px-4 py-3 shadow-xs"
              aria-label="Digitando"
            >
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="size-2 rounded-full bg-muted-foreground"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {onSend ? (
        <Composer onSend={onSend} />
      ) : (
        <div className="shrink-0 bg-background" style={{ height: 'var(--safe-bottom)' }} />
      )}
    </div>
  )
}

function Bubble({ msg, onPick }: { msg: Msg; onPick: (choice: string) => void }) {
  const navigate = useNavigate()
  const mine = msg.from === 'me'
  return (
    <>
      {msg.day && (
        <p className="mx-auto my-1 rounded-full bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs">{msg.day}</p>
      )}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={cn('flex max-w-[85%] flex-col gap-1', mine ? 'self-end items-end' : 'self-start')}
      >
        <div
          className={cn(
            'flex flex-col gap-2 rounded-2xl px-3 py-2 text-[15px] leading-snug shadow-xs',
            mine ? 'rounded-tr-sm bg-foreground text-background' : 'rounded-tl-sm bg-background',
          )}
        >
          {msg.audio !== undefined && <AudioLine seconds={msg.audio} transcribed={msg.transcribed} />}
          {msg.text && <p className="whitespace-pre-line">{msg.text}</p>}
          {msg.items && (
            <ul className="flex flex-col gap-2">
              {msg.items.map((it) => (
                <li key={it.title} className="flex flex-col">
                  <span className="font-semibold">{it.title}</span>
                  <span className={cn(mine ? 'text-background/80' : 'text-muted-foreground')}>{it.text}</span>
                </li>
              ))}
            </ul>
          )}
          {msg.link && (
            <button
              type="button"
              onClick={() => navigate(msg.link!.path)}
              className="flex items-center gap-3 rounded-xl border bg-muted/60 p-3 text-left active:bg-muted"
            >
              <HugeiconsIcon icon={LinkSquare02Icon} strokeWidth={2} className="size-5 shrink-0 text-muted-foreground" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{msg.link.title}</span>
                <span className="truncate text-xs text-muted-foreground">ginga.app · {msg.link.sub}</span>
              </span>
              <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4 shrink-0 text-muted-foreground" />
            </button>
          )}
          <span className={cn('flex items-center gap-1 self-end text-[11px]', mine ? 'text-background/60' : 'text-muted-foreground')}>
            {msg.time}
            {mine && <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} className="size-3.5" />}
          </span>
        </div>
        {/* Botões de resposta: somem depois da escolha (a resposta aparece como mensagem da pessoa). */}
        {msg.choices && !msg.picked && (
          <div className="flex w-full flex-col gap-1.5">
            {msg.choices.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onPick(c.id)}
                  className="flex h-11 items-center justify-center rounded-xl bg-background px-4 text-[15px] font-medium shadow-xs active:bg-background/70"
                >
                  {c.label}
                </button>
              ))}
          </div>
        )}
      </motion.div>
    </>
  )
}

/** Áudio na conversa: o play é só desenho (o áudio é apagado depois da transcrição, não dá para ouvir). */
function AudioLine({ seconds, transcribed }: { seconds: number; transcribed?: boolean }) {
  return (
    <div className="flex min-w-52 flex-col gap-1">
      <div className="flex items-center gap-2">
        <HugeiconsIcon icon={PlayIcon} strokeWidth={2} className="size-5 opacity-40" />
        <Wave bars={22} className="h-6 flex-1 opacity-60" />
        <span className="text-xs tabular-nums opacity-70">{fmt(seconds)}</span>
      </div>
      <span className="text-[11px] opacity-70">{transcribed ? 'Transcrito · áudio apagado' : 'Transcrevendo...'}</span>
    </div>
  )
}

/** Forma de onda fixa (alturas pseudoaleatórias), ou animada quando está gravando. */
function Wave({ bars, live, className }: { bars: number; live?: boolean; className?: string }) {
  return (
    <span className={cn('flex items-center gap-[2px]', className)} aria-hidden>
      {Array.from({ length: bars }, (_, i) => {
        const h = 25 + ((i * 37) % 70)
        return live ? (
          <motion.span
            key={i}
            className="w-[3px] rounded-full bg-current"
            animate={{ height: [`${h * 0.4}%`, `${h}%`, `${h * 0.5}%`] }}
            transition={{ duration: 0.8, repeat: Infinity, delay: (i % 5) * 0.1 }}
          />
        ) : (
          <span key={i} className="w-[3px] rounded-full bg-current" style={{ height: `${h}%` }} />
        )
      })}
    </span>
  )
}

/**
 * Caixa de mensagem. Vazia: o microfone (toque para gravar). Gravando: lixeira, tempo, onda e enviar. Com texto: enviar.
 * Sobe junto com o teclado simulado (--kb).
 */
function Composer({ onSend }: { onSend: (kind: { audio: number } | { text: string }) => void }) {
  const [text, setText] = useState('')
  const [rec, setRec] = useState<number | null>(null)
  const keys = useTextKeyboard()
  useEffect(() => {
    if (rec === null) return
    const t = window.setInterval(() => setRec((s) => (s === null ? s : s + 1)), 1000)
    return () => window.clearInterval(t)
  }, [rec === null]) // eslint-disable-line react-hooks/exhaustive-deps

  const sendText = () => {
    const t = text.trim()
    if (!t) return
    onSend({ text: t })
    setText('')
  }

  let body: ReactNode
  if (rec !== null) {
    body = (
      <>
        <button type="button" aria-label="Apagar gravação" onClick={() => setRec(null)} className="flex size-11 items-center justify-center text-muted-foreground">
          <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} className="size-6" />
        </button>
        <div className="flex h-11 flex-1 items-center gap-3 rounded-full bg-muted px-4">
          <motion.span className="size-2.5 rounded-full bg-foreground" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
          <span className="text-sm tabular-nums">{fmt(rec)}</span>
          <Wave bars={18} live className="h-5 flex-1 text-muted-foreground" />
        </div>
        <button
          type="button"
          aria-label="Enviar áudio"
          onClick={() => {
            onSend({ audio: Math.max(rec, 4) })
            setRec(null)
          }}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
        >
          <HugeiconsIcon icon={SentIcon} strokeWidth={2} className="size-5" />
        </button>
      </>
    )
  } else {
    body = (
      <>
        <input
          {...keys.props}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendText()}
          placeholder="Mensagem"
          className="h-11 min-w-0 flex-1 rounded-full bg-muted px-4 text-[15px] outline-none placeholder:text-muted-foreground"
        />
        {text.trim() ? (
          <button type="button" aria-label="Enviar" onClick={sendText} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
            <HugeiconsIcon icon={SentIcon} strokeWidth={2} className="size-5" />
          </button>
        ) : (
          <button
            type="button"
            aria-label="Gravar áudio"
            onClick={() => {
              keys.release()
              ;(document.activeElement as HTMLElement | null)?.blur?.()
              setRec(0)
            }}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
          >
            <HugeiconsIcon icon={Mic01Icon} strokeWidth={2} className="size-5" />
          </button>
        )}
      </>
    )
  }

  return (
    <div
      className="flex shrink-0 items-center gap-2 border-t bg-background px-2 pt-2 transition-[padding-bottom] duration-200"
      style={{ paddingBottom: 'max(calc(var(--safe-bottom) + 4px), calc(var(--kb, 0px) + 8px))' }}
    >
      {body}
    </div>
  )
}
