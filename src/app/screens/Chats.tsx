import { useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { Call02Icon, Camera01Icon, Chatting01Icon, Mic01Icon, MoreHorizontalIcon, PlusSignIcon, Search01Icon, UserGroupIcon, Wifi01Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { ChatScreen, VerifiedBadge, WA } from '../components/chat'
import { ClubCrest } from '../components/club-crest'
import { StatusBar } from '../system/status-bar'
import { brand, useClub } from '../club'
import { COACH_PHOTO } from '../data'
import { store, useStore, type Msg } from '../store'

/** A conversa foi aberta pela lista (o voltar do cabeçalho volta no histórico, com a animação de voltar). */
let fromList = false

/** Última mensagem da conversa do treinador que ele viu (a lista mostra as que chegaram depois como não lidas). */
let seenId: string | null = null

/** WhatsApp do treinador com o Ginga: onde ele manda o áudio depois do treino e recebe os lembretes e links. */
export function CoachChatScreen() {
  const navigate = useNavigate()
  const { coachChat, typing, run } = useStore()
  const club = useClub()
  // O que está na conversa aberta conta como lido.
  useEffect(() => {
    seenId = coachChat[coachChat.length - 1]?.id ?? null
  }, [coachChat])
  return (
    // `run` muda no "Voltar ao início": a barra de mensagem volta vazia, sem gravação pela metade.
    <ChatScreen
      key={run}
      title={club.name}
      subtitle="Conta comercial"
      messages={coachChat}
      typing={typing === 'coach'}
      onPick={(msg, c) => store.pick('coach', msg, c)}
      onSend={(k) => store.send(k)}
      onBack={() => (fromList ? navigate(-1) : navigate('/', { replace: true, state: { back: true } }))}
    />
  )
}

/** WhatsApp da família (Paula, mãe do Theo): consentimento e, depois, o link da avaliação do semestre. */
export function FamilyChatScreen() {
  const { familyChat, typing } = useStore()
  const club = useClub()
  return (
    <ChatScreen
      title={club.name}
      subtitle="Conta comercial"
      messages={familyChat}
      typing={typing === 'family'}
      onPick={(msg, c) => store.pick('family', msg, c)}
    />
  )
}

/** Texto da última mensagem na lista, como o WhatsApp resume. */
function preview(msg: Msg | undefined) {
  if (!msg) return ''
  if (msg.audio !== undefined) return `Mensagem de voz (0:${String(msg.audio).padStart(2, '0')})`
  return msg.text ?? msg.items?.map((x) => x.title).join(' · ') ?? msg.link?.title ?? ''
}


/** Nome, hora, última mensagem e não lidas de uma linha da lista. */
function Row({ name, time, text, unread, last }: { name: ReactNode; time: string; text: ReactNode; unread: number; last?: boolean }) {
  return (
    <span className={cn('flex min-w-0 flex-1 flex-col gap-0.5 py-3', !last && 'border-b border-black/10')}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1 text-[17px] font-semibold">{name}</span>
        <span className="shrink-0 text-[14px]" style={{ color: unread ? WA.unread : WA.meta }}>
          {time}
        </span>
      </span>
      <span className="flex items-start justify-between gap-2">
        <span className="line-clamp-2 text-[15px] leading-snug" style={{ color: WA.meta }}>
          {text}
        </span>
        {unread > 0 && (
          <span className="mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[13px] font-semibold text-white" style={{ backgroundColor: WA.unread }}>
            {unread}
          </span>
        )}
      </span>
    </span>
  )
}

/**
 * Lista de conversas do WhatsApp do treinador (iPhone, tema claro), a tela que abre depois da tela inicial. Só a conta
 * do clube escolhido na tela inicial (white label: nome, escudo e verificado), com as mensagens novas. Para trocar de
 * clube, só voltando à tela inicial.
 */
export function ConversationsScreen() {
  const navigate = useNavigate()
  const { coachChat } = useStore()
  const club = useClub()
  const last = coachChat[coachChat.length - 1]
  const seenAt = seenId ? coachChat.findIndex((x) => x.id === seenId) : -1
  const lastMine = coachChat.map((x) => x.from).lastIndexOf('me')
  const unread = coachChat.slice(Math.max(seenAt, lastMine) + 1).filter((x) => x.from === 'bot').length
  const totalUnread = unread

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-white" style={{ color: WA.text, fontFamily: 'var(--font-ios)' }}>
      <StatusBar />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain" style={{ paddingTop: 'calc(var(--safe-top) + 4px)', paddingBottom: 'calc(var(--safe-bottom) + 84px)' }}>
        {/* Topo do WhatsApp atual no iPhone: "..." num círculo branco, câmera solta e "+" no círculo verde. */}
        <div className="flex items-center justify-between px-4 py-1.5" aria-hidden>
          <span className="flex size-10 items-center justify-center rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.12)]">
            <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2.4} className="size-5" />
          </span>
          <span className="flex items-center gap-4">
            <HugeiconsIcon icon={Camera01Icon} strokeWidth={1.8} className="size-6" />
            <span className="flex size-10 items-center justify-center rounded-full text-white" style={{ backgroundColor: WA.unread }}>
              <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2.4} className="size-5" />
            </span>
          </span>
        </div>
        <h1 className="px-4 pt-1 text-[34px] leading-tight font-bold tracking-tight">Conversas</h1>
        <div className="mx-4 mt-2.5 flex h-10 items-center gap-2 rounded-full bg-[#F0F2F5] px-3.5 text-[16px]" style={{ color: WA.meta }} aria-hidden>
          <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-[18px]" />
          Pesquisar
        </div>
        {/* Filtros em pílulas com contorno; a ativa, verde-clara com a borda verde. */}
        <div className="flex items-center gap-2 overflow-hidden px-4 pt-3 pb-1.5 text-[14px] font-medium" aria-hidden>
          {['Tudo', 'Não lidas', 'Favoritas', 'Grupos'].map((f, i) => (
            <span
              key={f}
              className={cn('shrink-0 rounded-full border px-3 py-1 whitespace-nowrap', i === 0 ? 'border-[#1DAA61]/60 bg-[#D9FDD3] text-[#0A5C36]' : 'border-[#D1D7DB] bg-white')}
              style={i ? { color: WA.meta } : undefined}
            >
              {f}
              {i === 1 && totalUnread > 0 && <span className="ml-1">{totalUnread}</span>}
            </span>
          ))}
          <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[#D1D7DB]" style={{ color: WA.text }}>
            <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} className="size-4" />
          </span>
        </div>

        <ul className="flex flex-col pt-1">
          <li>
            <button
              type="button"
              data-chat-row="home"
              onClick={() => {
                fromList = true
                navigate('/conversa')
              }} className="flex w-full items-center gap-3 px-4 text-left active:bg-[#F0F2F5]">
              <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-black/10">
                <ClubCrest club={club} size={34} />
              </span>
              <Row
                name={
                  <>
                    <span className="truncate">{club.name}</span>
                    <VerifiedBadge />
                  </>
                }
                time={last?.time ?? ''}
                text={
                  <>
                    {last?.audio !== undefined && <HugeiconsIcon icon={Mic01Icon} strokeWidth={2} className="mr-0.5 inline size-4 align-[-2px]" />}
                    {brand(preview(last), club)}
                  </>
                }
                unread={unread}
              />
            </button>
          </li>
        </ul>
      </div>

      {/* Barra de abas do WhatsApp atual no iPhone: flutuante e arredondada, com fundo cinza atrás de Conversas (só desenho). */}
      <nav
        className="pointer-events-none absolute inset-x-3 z-10 grid grid-cols-5 rounded-full bg-white/90 p-1 text-[11px] font-medium shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_6px_20px_rgba(0,0,0,0.12)] backdrop-blur-xl"
        style={{ bottom: 'calc(var(--safe-bottom) + 2px)', color: WA.text }}
        aria-hidden
      >
        {[
          { label: 'Atualizações', icon: Wifi01Icon },
          { label: 'Ligações', icon: Call02Icon },
          { label: 'Contatos', icon: UserGroupIcon },
          { label: 'Conversas', icon: Chatting01Icon, on: true },
          { label: 'Você' },
        ].map((t) => (
          <span key={t.label} className={cn('relative flex flex-col items-center gap-0.5 rounded-full py-1.5', t.on && 'bg-[#EBEBEB]')}>
            {t.icon ? (
              <HugeiconsIcon icon={t.icon} strokeWidth={t.on ? 2.2 : 1.8} className="size-6" />
            ) : (
              <img src={import.meta.env.BASE_URL + COACH_PHOTO} alt="" className="size-6 rounded-full object-cover" draggable={false} />
            )}
            {t.label}
            {t.on && totalUnread > 0 && (
              <span className="absolute top-0.5 left-1/2 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white" style={{ backgroundColor: WA.unread }}>
                {totalUnread}
              </span>
            )}
          </span>
        ))}
      </nav>
    </div>
  )
}
