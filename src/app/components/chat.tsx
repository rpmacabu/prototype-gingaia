import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, ArrowDown01Icon, Call02Icon, Camera01Icon, Delete02Icon, LinkSquare02Icon, LockIcon, Mic01Icon, PlusSignIcon, StickerIcon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { StatusBar } from '../system/status-bar'
import { useTextKeyboard } from '../system/keyboard'
import type { Msg } from '../store'
import { ClubCrest } from './club-crest'
import { leaveWeb, openFromApp } from './web'
import { brand, useClub } from '../club'
import { COACH_PHOTO, type Club } from '../data'

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Cores do WhatsApp (iOS, tema claro), para a conversa parecer a de verdade. O resto do protótipo usa a paleta do Ginga;
 * aqui, só no avatar da conta do clube.
 */
export const WA = {
  wallpaper: '#EFEAE2',
  bar: '#F6F6F6',
  out: '#D9FDD3',
  in: '#FFFFFF',
  text: '#111B21',
  meta: '#667781',
  read: '#53BDEB',
  green: '#25D366',
  action: '#1DAA61',
  /** Verde das não lidas e do "+" na lista de conversas. */
  unread: '#1DAA61',
  red: '#F15C6D',
  icon: '#3B4A54',
}

/** Papel de parede do WhatsApp no iPhone (bege com os desenhos claros), em public/whatsapp. */
const WALLPAPER = `url("${import.meta.env.BASE_URL}whatsapp/fundo-bege.webp")`

/**
 * Conversa de WhatsApp com o Ginga (conta comercial do clube), com as cores e a interação do WhatsApp no iPhone:
 * papel de parede bege, bolhas com rabinho, hora e check duplo dentro da bolha, "digitando..." no cabeçalho e, se
 * `onSend`, a barra de mensagem com o microfone de segurar para gravar.
 */
export function ChatScreen({
  title,
  subtitle,
  messages,
  typing,
  onPick,
  onSend,
  onBack,
}: {
  title: string
  subtitle: string
  messages: Msg[]
  typing: boolean
  onPick: (msgId: string, choice: string) => void
  onSend?: (kind: { audio: number } | { text: string }) => void
  /** Voltar do cabeçalho (para a lista de conversas). Sem ele, o botão é só desenho. */
  onBack?: () => void
}) {
  const club = useClub()
  const scroller = useRef<HTMLDivElement>(null)
  // Voltou à conversa: a próxima página aberta por link começa um histórico novo no navegador.
  useEffect(() => leaveWeb(), [])
  // Sempre na última mensagem: ao abrir, já no fim (sem rolar na frente da pessoa); a cada mensagem nova, rolando.
  const opened = useRef(false)
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: opened.current ? 'smooth' : 'auto' })
    opened.current = true
  }, [messages.length, typing])
  // As mensagens que já estavam na conversa quando ela abriu aparecem paradas; só as novas entram deslizando.
  const [seen] = useState(() => new Set(messages.map((m) => m.id)))

  return (
    <div
      className="absolute inset-0 flex flex-col overflow-hidden"
      style={{ backgroundColor: WA.wallpaper, backgroundImage: WALLPAPER, backgroundSize: 'cover', backgroundPosition: 'center', color: WA.text }}
    >
      <StatusBar />
      {/* Cabeçalho do WhatsApp atual no iPhone: voltar num círculo, avatar, nome e "Conta comercial", ligação numa pílula. */}
      <header className="z-10 flex shrink-0 items-center gap-2.5 px-3 pb-2" style={{ paddingTop: 'calc(var(--safe-top) + 6px)', backgroundColor: WA.bar }}>
        <button
          type="button"
          aria-label="Conversas"
          onClick={onBack}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)] active:bg-[#F0F0F0]"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2.2} className="size-6" />
        </button>
        {/* Avatar da conta do clube: o escudo do clube da vez num círculo branco. */}
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-black/10" aria-hidden>
          <ClubCrest size={24} />
        </span>
        <div className="min-w-0 flex-1">
          {/* Nome da conta com o selo azul de verificada, como o WhatsApp mostra nas empresas verificadas. */}
          <p className="flex min-w-0 items-center gap-1 text-[17px] leading-tight font-semibold">
            <span className="truncate">{title}</span>
            <VerifiedBadge />
          </p>
          <p className="truncate text-[13px] leading-tight" style={{ color: WA.meta }}>
            {typing ? 'digitando...' : subtitle}
          </p>
        </div>
        <span className="flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-white px-3 shadow-[0_1px_3px_rgba(0,0,0,0.12)]" aria-hidden>
          <HugeiconsIcon icon={Call02Icon} strokeWidth={1.8} className="size-5" />
          <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2} className="size-4" />
        </span>
      </header>

      <div ref={scroller} className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain px-3 py-3">
        {messages.map((msg, i) => (
          <Bubble key={msg.id} msg={branded(msg, club)} first={i === 0} enter={!seen.has(msg.id)} onPick={(c) => onPick(msg.id, c)} />
        ))}
      </div>

      <Composer onSend={onSend} />
    </div>
  )
}

/** Relógio de mensagem ainda enviando. */
function Clock() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-label="Enviando" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="8" cy="8" r="6.2" />
      <path d="M8 4.8V8l2.2 1.4" />
    </svg>
  )
}

/** A mensagem com o nome do clube da vez no lugar de `{clube}` (white label). */
const branded = (msg: Msg, club: Club): Msg => ({
  ...msg,
  text: msg.text && brand(msg.text, club),
  link: msg.link && { ...msg.link, title: brand(msg.link.title, club) },
})

/** Selo de conta verificada do WhatsApp: círculo azul ondulado com o check branco. */
export function VerifiedBadge() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" className="shrink-0" aria-label="Conta verificada">
      <path
        d="M12 1.6l2.4 1.8 3-.2 1 2.8 2.6 1.5-.8 2.9 1.2 2.7-2.3 1.9-.4 3-3 .5-1.8 2.4-2.9-1-2.9 1-1.8-2.4-3-.5-.4-3-2.3-1.9 1.2-2.7-.8-2.9 2.6-1.5 1-2.8 3 .2z"
        fill="#1D9BF0"
      />
      <path d="m7.8 12.2 2.8 2.8 5.6-5.8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Check duplo azul (lida), como nas mensagens enviadas do WhatsApp. */
function ReadTicks() {
  return (
    <svg viewBox="0 0 16 11" width="16" height="11" aria-label="Lida" style={{ color: WA.read }}>
      <path d="M11.07.65 4.8 8.32 1.97 5.66l-.92.98 3.87 3.64 7.2-8.8zM15.07.65 8.8 8.32l-.7-.66-.92.98 1.74 1.64 7.2-8.8z" fill="currentColor" />
    </svg>
  )
}

const SHADOW = 'shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]'

/** Seta de responder dos botões de resposta rápida, só no traço, como a do WhatsApp. */
function ReplyGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden>
      <path
        d="M9.5 5 3 11.25l6.5 6.25v-3.9c5 0 8.6 1.5 11.5 5.4-.9-5.5-4.4-10.1-11.5-11V5z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Botão de mensagem de empresa (URL ou resposta rápida), como no WhatsApp do iPhone: faz parte da bolha, separado do
 * texto e dos outros botões por uma linha fina, com ícone e texto verde no meio, sem negrito.
 */
function BubbleButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-11 w-full items-center justify-center gap-2 border-t border-black/10 px-4 text-[16px] active:bg-black/5"
      style={{ color: WA.action }}
    >
      {children}
    </button>
  )
}

/**
 * Uma mensagem. Do Ginga, só o que a API do WhatsApp para empresas permite: texto; mensagem com botão de URL
 * (cabeçalho, texto, rodapé e um botão que abre a página no navegador); e botões de resposta rápida (até 3). Os botões
 * ficam dentro da bolha, embaixo do texto, um por linha, e os de resposta somem depois da escolha (a resposta aparece como mensagem da
 * pessoa). Antes da primeira mensagem, o aviso amarelo que o WhatsApp mostra nas conversas com empresas que usam a
 * API da Meta (Cloud API).
 */
function Bubble({ msg, first, enter, onPick }: { msg: Msg; first: boolean; enter: boolean; onPick: (choice: string) => void }) {
  const navigate = useNavigate()
  const mine = msg.from === 'me'
  const choices = msg.choices && !msg.picked ? msg.choices : null
  return (
    <>
      {msg.day && (
        <p className={cn('mx-auto my-1.5 rounded-full bg-white px-3 py-1 text-[13px] font-semibold', SHADOW)} style={{ color: WA.text }}>
          {msg.day}
        </p>
      )}
      {first && (
        <p className="mx-5 mb-1.5 rounded-lg px-3 py-1.5 text-center text-xs leading-snug" style={{ backgroundColor: '#FFEECD', color: '#54656F' }}>
          <HugeiconsIcon icon={LockIcon} strokeWidth={2} className="mr-1 inline size-3 align-[-1px]" />
          Esta empresa usa um serviço seguro da Meta para gerenciar esta conversa. <span className="font-semibold" style={{ color: WA.text }}>Saiba mais</span>
        </p>
      )}
      <motion.div
        initial={enter ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={cn('flex max-w-[85%] flex-col gap-1.5', mine ? 'self-end items-end' : 'self-start', (msg.link || choices) && 'w-[85%]')}
      >
        <div
          className={cn('flex flex-col self-stretch overflow-hidden rounded-2xl', SHADOW, mine && 'self-end')}
          style={{ backgroundColor: mine ? WA.out : WA.in }}
        >
          <div className="flex flex-col gap-1.5 px-3 pt-2 pb-1.5 text-[16px] leading-snug">
            {msg.link && <p className="font-semibold">{msg.link.title}</p>}
            {msg.audio !== undefined && <AudioLine seconds={msg.audio} />}
            {msg.text && <p className="whitespace-pre-line">{msg.text}</p>}
            {msg.items && (
              <ul className="flex list-disc flex-col gap-1 pl-5">
                {msg.items.map((it) => (
                  <li key={it.title}>
                    <span className="font-semibold">{it.title}</span>: {it.text}
                  </li>
                ))}
              </ul>
            )}
            <span className="-mt-0.5 flex items-end justify-between gap-3 text-[11px]" style={{ color: WA.meta }}>
              {/* Rodapé da mensagem com botão de URL (até 60 caracteres). */}
              <span className="text-[13px]">{msg.link ? msg.link.sub : ''}</span>
              <span className="flex shrink-0 items-center gap-1">
                {msg.time}
                {mine && (msg.audio !== undefined && !msg.transcribed ? <Clock /> : <ReadTicks />)}
              </span>
            </span>
          </div>
          {msg.link && (
            <BubbleButton
              onClick={() => {
                openFromApp()
                navigate(msg.link!.path)
              }}
            >
              <HugeiconsIcon icon={LinkSquare02Icon} strokeWidth={1.8} className="size-5" />
              {msg.link.label}
            </BubbleButton>
          )}
          {choices?.map((c) => (
            <BubbleButton key={c.id} onClick={() => onPick(c.id)}>
              <ReplyGlyph />
              {c.label}
            </BubbleButton>
          ))}
        </div>
      </motion.div>
    </>
  )
}

/** Ícone de play cheio, como o do WhatsApp. */
function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
      <path d="M7 4.8v14.4c0 .8.9 1.3 1.6.8l11-7.2c.6-.4.6-1.2 0-1.6l-11-7.2C7.9 3.5 7 4 7 4.8z" fill="currentColor" />
    </svg>
  )
}

/** Ícone de pausa cheio. */
function PauseGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
      <rect x="6" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" />
      <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" fill="currentColor" />
    </svg>
  )
}

const AUDIO_BARS = 30

/**
 * Mensagem de voz enviada, igual à do WhatsApp: foto com o selo do microfone, play, forma de onda com a bolinha do
 * progresso e a duração. Nenhum áudio tem som: o play só faz a bolinha andar pela onda, no tempo da duração. O aviso
 * de que a cópia do Ginga foi apagada fica na resposta do Ginga.
 */
function AudioLine({ seconds }: { seconds: number }) {
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)

  // Só a animação, no tempo da duração.
  useEffect(() => {
    if (!playing) return
    const start = performance.now() - pos * seconds * 1000
    const t = window.setInterval(() => {
      const p = Math.min((performance.now() - start) / (seconds * 1000), 1)
      setPos(p)
      if (p >= 1) {
        setPlaying(false)
        setPos(0)
      }
    }, 100)
    return () => window.clearInterval(t)
  }, [playing]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => setPlaying(!playing)

  const shown = playing || pos > 0 ? Math.floor(pos * seconds) : seconds
  const lit = Math.round(pos * AUDIO_BARS)
  return (
    <div className="flex min-w-60 items-center gap-2 pt-0.5">
      {/* Foto de quem mandou o áudio (o treinador), com o selo do microfone. */}
      <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-[#DFE5E7]">
        <img src={import.meta.env.BASE_URL + COACH_PHOTO} alt="" className="size-11 rounded-full object-cover" draggable={false} />
        <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full" style={{ backgroundColor: WA.out }}>
          <HugeiconsIcon icon={Mic01Icon} strokeWidth={2.4} className="size-3.5" style={{ color: WA.read }} />
        </span>
      </span>
      <button
        type="button"
        aria-label={playing ? 'Pausar áudio' : 'Ouvir áudio'}
        onClick={toggle}
        className="flex size-8 shrink-0 items-center justify-center"
        style={{ color: '#54656F' }}
      >
        {playing ? <PauseGlyph /> : <PlayGlyph />}
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="relative flex h-6 items-center gap-[2px]" aria-hidden>
          {Array.from({ length: AUDIO_BARS }, (_, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full"
              style={{ height: `${25 + ((i * 37) % 70)}%`, backgroundColor: i < lit ? '#54656F' : '#A5B0B5' }}
            />
          ))}
          <span className="absolute size-3 -translate-x-1/2 rounded-full" style={{ left: `${pos * 100}%`, backgroundColor: WA.read }} />
        </span>
        <span className="text-[11px] tabular-nums" style={{ color: WA.meta }}>
          {fmt(shown)}
        </span>
      </div>
    </div>
  )
}

/** Forma de onda fixa (alturas pseudoaleatórias), ou andando quando está gravando. */
function Wave({ bars, live, className, color }: { bars: number; live?: boolean; className?: string; color?: string }) {
  return (
    <span className={cn('flex items-center gap-[2px]', className)} style={{ color }} aria-hidden>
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

/** Seta de enviar do WhatsApp, branca no círculo verde. */
function SendGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      <path d="M4.6 20.1 21 12 4.6 3.9l.02 6.3L16 12 4.62 13.8z" fill="currentColor" />
    </svg>
  )
}

type Rec = { seconds: number; paused: boolean }

/**
 * Barra de mensagem do WhatsApp. Vazia: "+", campo com figurinha, câmera e microfone. Com texto: o botão verde de
 * enviar. Microfone, como no WhatsApp atual: um toque abre a barra de gravação (tempo, onda, lixeira, pausa e enviar).
 * Sem segurar nem arrastar (o gesto de travar atrapalhava no teste). Sem `onSend` (WhatsApp da família), a barra
 * aparece mas não faz nada. Sobe junto com o teclado simulado (--kb).
 */
function Composer({ onSend }: { onSend?: (kind: { audio: number } | { text: string }) => void }) {
  const [text, setText] = useState('')
  const [rec, setRec] = useState<Rec | null>(null)
  const keys = useTextKeyboard()

  // Cronômetro: anda de segundo em segundo enquanto grava (parado na pausa).
  const recording = rec !== null && !rec.paused
  useEffect(() => {
    if (!recording) return
    const t = window.setInterval(() => setRec((r) => (r ? { ...r, seconds: r.seconds + 1 } : r)), 1000)
    return () => window.clearInterval(t)
  }, [recording])

  const sendAudio = (seconds: number) => {
    onSend?.({ audio: Math.max(seconds, 4) })
    setRec(null)
  }

  const sendText = () => {
    const t = text.trim()
    if (!t || !onSend) return
    onSend({ text: t })
    setText('')
  }

  /** Toque no microfone: fecha o teclado e começa a gravar. */
  const startRec = () => {
    if (!onSend || rec) return
    keys.release()
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    setRec({ seconds: 0, paused: false })
  }

  const iconBtn = 'flex size-10 shrink-0 items-center justify-center'
  let body: ReactNode

  if (rec) {
    // Gravando: tempo e onda em cima; lixeira, pausa e enviar embaixo.
    body = (
      <div className="flex w-full flex-col gap-2 px-1">
        {/* Tempo à esquerda e a onda nascendo da direita, com pontinhos antes dela, como no WhatsApp atual. */}
        <div className="flex h-10 items-center gap-3 rounded-full bg-white px-4 shadow-[0_1px_3px_rgba(0,0,0,0.12)]">
          <span className="text-[15px] tabular-nums">{fmt(rec.seconds)}</span>
          <span className="flex min-w-0 flex-1 items-center justify-end gap-1 overflow-hidden">
            <span className="h-0 flex-1 border-t-2 border-dotted" style={{ borderColor: '#B5BEC3' }} />
            <Wave bars={Math.min(26, 3 + rec.seconds * 3)} live={!rec.paused} className="h-5 shrink-0" color="#54656F" />
          </span>
        </div>
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Apagar gravação" onClick={() => setRec(null)} className={iconBtn}>
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={1.8} className="size-6" style={{ color: WA.red }} />
          </button>
          <button
            type="button"
            aria-label={rec.paused ? 'Continuar gravando' : 'Pausar gravação'}
            onClick={() => setRec({ ...rec, paused: !rec.paused })}
            className="flex size-10 items-center justify-center"
            style={{ color: rec.paused ? WA.red : WA.text }}
          >
            {rec.paused ? <HugeiconsIcon icon={Mic01Icon} strokeWidth={2.2} className="size-6" /> : <PauseGlyph />}
          </button>
          <button
            type="button"
            aria-label="Enviar áudio"
            onClick={() => sendAudio(rec.seconds)}
            className="flex size-11 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: WA.unread }}
          >
            <SendGlyph />
          </button>
        </div>
      </div>
    )
  } else {
    body = (
      <>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]" aria-hidden>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={1.8} className="size-6" style={{ color: WA.text }} />
        </span>
        <div className="flex h-10 min-w-0 flex-1 items-center rounded-full bg-white pr-2.5 pl-4 shadow-[0_1px_3px_rgba(0,0,0,0.12)]">
          <input
            {...keys.props}
            value={text}
            disabled={!onSend}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendText()}
            aria-label="Mensagem"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none"
          />
          <HugeiconsIcon icon={StickerIcon} strokeWidth={1.8} className="size-5 shrink-0" style={{ color: WA.icon }} aria-hidden />
        </div>
        {text.trim() ? (
          <button
            type="button"
            aria-label="Enviar"
            onClick={sendText}
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: WA.unread }}
          >
            <SendGlyph />
          </button>
        ) : (
          <>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]" aria-hidden>
              <HugeiconsIcon icon={Camera01Icon} strokeWidth={1.8} className="size-[22px]" style={{ color: WA.text }} />
            </span>
            <button
              type="button"
              aria-label="Gravar áudio"
              onClick={startRec}
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-white select-none"
              style={{ backgroundColor: WA.unread }}
            >
              <HugeiconsIcon icon={Mic01Icon} strokeWidth={2} className="size-5" />
            </button>
          </>
        )}
      </>
    )
  }

  return (
    <div
      className="relative flex shrink-0 items-center gap-2 px-3 pt-2 transition-[padding-bottom] duration-200"
      style={{ backgroundColor: WA.bar, paddingBottom: 'max(calc(var(--safe-bottom) + 4px), calc(var(--kb, 0px) + 8px))' }}
    >
      {body}
    </div>
  )
}
