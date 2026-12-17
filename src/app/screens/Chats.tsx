import { ChatScreen } from '../components/chat'
import { CLUB } from '../data'
import { store, useStore } from '../store'

/** WhatsApp do treinador com o Ginga: onde ele manda o áudio depois do treino e recebe os lembretes e links. */
export function CoachChatScreen() {
  const { coachChat, typing, run } = useStore()
  return (
    // `run` muda no "Voltar ao início": a barra de mensagem volta vazia, sem gravação pela metade.
    <ChatScreen
      key={run}
      title={`Ginga IA · ${CLUB}`}
      subtitle="Conta comercial"
      messages={coachChat}
      typing={typing === 'coach'}
      onPick={(msg, c) => store.pick('coach', msg, c)}
      onSend={(k) => store.send(k)}
    />
  )
}

/** WhatsApp da família (Paula, mãe do Theo): consentimento e, depois, o link da avaliação do semestre. */
export function FamilyChatScreen() {
  const { familyChat, typing } = useStore()
  return (
    <ChatScreen
      title={CLUB}
      subtitle="Conta comercial"
      messages={familyChat}
      typing={typing === 'family'}
      onPick={(msg, c) => store.pick('family', msg, c)}
    />
  )
}
