import { useSyncExternalStore } from 'react'
import { ATHLETES, AUDIO_SPLIT, CRITERIA, EVALS, TASKS, type CriterionId, type Grade, type Persona, type TaskId } from './data'
import { hasHomeClub } from './club'

export type TaskStatus = 'feita' | 'pulada'

/** Situação de cada avaliação do semestre. "aguardando-familia": liberada pela coordenação, falta a família autorizar. */
export type ReviewStatus = 'rascunho' | 'aprovada' | 'liberada' | 'aguardando-familia' | 'poucos-registros'

export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  rascunho: 'Rascunho para revisar',
  aprovada: 'Enviada à coordenação',
  liberada: 'Liberada para a família',
  'aguardando-familia': 'Liberada, falta a família autorizar',
  'poucos-registros': 'Poucos registros',
}

/** Uma mensagem de WhatsApp (do Ginga ou da própria pessoa). */
export type Msg = {
  id: string
  from: 'me' | 'bot'
  time: string
  /** Separador de dia antes da mensagem ("Hoje", "9 de dezembro"). */
  day?: string
  text?: string
  /** Lista com um item por atleta (o que o Ginga entendeu do áudio). */
  items?: { title: string; text: string }[]
  /** Áudio da pessoa: duração em segundos. */
  audio?: number
  /** Áudio já transcrito e apagado. */
  transcribed?: boolean
  /** Botões de resposta. Depois de tocar um, os outros somem e o escolhido fica marcado. */
  choices?: { id: string; label: string }[]
  picked?: string
  /**
   * Botão de link (mensagem interativa com botão de URL da API do WhatsApp): abre uma página do Ginga, sem instalar
   * nada. `label` é o texto do botão (até 20 caracteres); `sub` vira o rodapé da mensagem.
   */
  link?: { title: string; sub: string; path: string; label: string }
}

type State = {
  coachChat: Msg[]
  familyChat: Msg[]
  /** O Ginga está "digitando" (no chat do treinador ou da família). */
  typing: 'coach' | 'family' | null
  /** Registros novos de hoje (tarefa 1), por atleta. */
  newNotes: { athlete: string; criterion: CriterionId; text: string }[]
  /** Qual Theo o treinador escolheu no áudio. */
  theoPick: string | null
  /** Etapa do fluxo do áudio: espera a escolha do Theo, a confirmação ou a correção. */
  audioStep: 'idle' | 'which' | 'confirm' | 'fix' | 'done'
  reviews: Record<string, ReviewStatus>
  consent: Record<string, boolean>
  /** Avaliações em andamento, por atleta: nota e texto editado de cada critério. */
  grades: Record<string, Partial<Record<CriterionId, Grade>>>
  edits: Record<string, Partial<Record<CriterionId, string>>>
  /** A família abriu a devolutiva. */
  familyRead: boolean
  /** Tarefa do teste na tela (índice em TASKS; igual ao total = todas encerradas). Uma por vez, na ordem fixa. */
  taskIndex: number
  taskStarted: boolean
  taskStatus: Partial<Record<TaskId, TaskStatus>>
  introDone: boolean
  freeMode: boolean
  run: number
  /** Sobe a cada começo de tarefa: as telas remontam (o "Parar" do "Ver fazendo" volta tudo ao começo, até a
   * marcação e a folha abertas na página). */
  epoch: number
  /** Quem está com o celular no modo livre e no tour (no teste, vale o da tarefa da vez). */
  persona: Persona
}

let seq = 0
const id = () => `m${++seq}`
const m = (msg: Omit<Msg, 'id'>): Msg => ({ id: id(), ...msg })

/** Conversa antiga do treinador com o Ginga: a boas-vindas de agosto e um áudio de semana passada. */
const coachHistory = (): Msg[] => [
  m({
    from: 'bot',
    day: '3 de agosto',
    time: '09:12',
    text: 'Oi, Marcos! Sou o Ginga, do {clube}. Depois do treino, me conte dos atletas que você quiser. Pode mandar áudio ou texto. Eu separo por atleta e guardo na ficha de cada um, nos critérios do clube. O áudio é apagado assim que eu transcrevo.',
  }),
  // Voz sintética (say, voz Reed pt-BR), lendo as observações do treino de 9/12. Não é voz de ninguém.
  // Duas trocas no meio do semestre (os registros delas existem no content/), para a conversa mostrar uso regular.
  m({ from: 'me', day: '18 de novembro', time: '18:47', audio: 28, transcribed: true }),
  m({ from: 'bot', time: '18:47', text: 'Guardei 3 registros: Lucas, Theo Lima e Heitor. O áudio foi apagado, ficou só o texto.' }),
  m({ from: 'me', day: '2 de dezembro', time: '19:10', audio: 33, transcribed: true }),
  m({ from: 'bot', time: '19:10', text: 'Guardei 3 registros: Gael, Gabriel e Bernardo. O áudio foi apagado, ficou só o texto.' }),
  m({ from: 'me', day: '9 de dezembro', time: '19:02', audio: 41, transcribed: true }),
  m({
    from: 'bot',
    time: '19:02',
    text: 'Guardei 4 registros: Theo Almeida, Miguel, Enzo e Davi. O áudio foi apagado, ficou só o texto.',
    link: { title: 'Sub-11 · {clube}', sub: 'Turma e fichas dos atletas', path: '/turma', label: 'Ver a Sub-11' },
  }),
]

const reminder = (): Msg =>
  m({
    from: 'bot',
    day: 'Hoje',
    time: '16:30',
    items: [
      { title: 'Treino do Sub-11 hoje, 17h30', text: 'Do último treino (09/12): Davi (passe de primeira) e Theo Almeida (dividida pelo alto).' },
      { title: 'Sem nenhum registro há mais de 3 semanas', text: 'Heitor (27 dias), Samuel (24 dias) e Benício (22 dias).' },
    ],
    link: { title: 'Sub-11 · {clube}', sub: 'Pendências e turmas', path: '/hoje', label: 'Abrir o Ginga' },
  })

const reviewCall = (): Msg =>
  m({
    from: 'bot',
    day: 'Hoje',
    time: '10:15',
    text: 'Fim de semestre! Os rascunhos das avaliações do Sub-11 estão prontos, no modelo do clube, montados a partir dos seus registros. A coordenação pediu até sexta, 18/12. A nota de cada critério é você quem dá.',
    link: { title: 'Avaliações do semestre', sub: 'Sub-11 · 16 atletas', path: '/avaliacoes', label: 'Ver avaliações' },
  })

// Primeira mensagem do clube para a família: modelo aprovado (template) do WhatsApp, com botões de resposta de até 25 caracteres.
const consentAsk = (): Msg =>
  m({
    from: 'bot',
    day: 'Hoje',
    time: '11:40',
    text: 'Olá, Paula! Aqui é o {clube}. Os treinadores do Theo registram por aqui o que observam nos treinos, e no fim do semestre você recebe uma avaliação dele. Para isso precisamos da sua autorização, porque o Theo é menor de idade.\n\nO que guardamos: só o texto das observações dos treinadores. Nada de áudio, vídeo ou foto.\nQuem vê: o treinador, a coordenação do clube e você.\nVocê pode pedir para apagar tudo quando quiser.',
    choices: [
      { id: 'autorizo', label: 'Autorizo' },
      { id: 'saber', label: 'Quero entender melhor' },
      { id: 'nao', label: 'Não autorizo' },
    ],
  })

const baseReviews = (): Record<string, ReviewStatus> => Object.fromEntries(ATHLETES.map((x) => [x.id, x.review]))
const baseConsent = (): Record<string, boolean> => Object.fromEntries(ATHLETES.map((x) => [x.id, x.consent]))

/** Conceitos que o treinador deu ao Theo A. (estado de partida da tarefa 4 em diante). */
const THEO_GRADES: Record<CriterionId, Grade> = {
  passe: 3,
  decisao: 3,
  posicionamento: 4,
  coragem: 2,
  atitude: 5,
}

const initial = (run = 0): State => ({
  coachChat: coachHistory(),
  familyChat: [consentAsk()],
  typing: null,
  newNotes: [],
  theoPick: null,
  audioStep: 'idle',
  reviews: baseReviews(),
  consent: baseConsent(),
  grades: {},
  edits: {},
  familyRead: false,
  taskIndex: 0,
  taskStarted: false,
  taskStatus: {},
  introDone: false,
  freeMode: false,
  run,
  epoch: 0,
  persona: 'treinador',
})

/**
 * Primeira visita: a tela inicial, onde a pessoa escolhe o clube. Nas próximas (o clube fica guardado no navegador), o
 * app abre direto no modo livre. O "Recomeçar" e o "Voltar ao início" do fim do teste voltam para a tela inicial.
 */
const demoUrl = () => new URLSearchParams(location.search).get('demo') === '1'
// Com ?demo=1 (Auto mode) e o clube já escolhido, abre direto no teste, sem a tela inicial.
const start = (run?: number): State =>
  hasHomeClub() ? { ...initial(run), introDone: true, freeMode: !demoUrl() } : initial(run)

let state = start()
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useStore = () => useSyncExternalStore(subscribe, () => state)

/** Respostas do Ginga chegam depois do "digitando...". O `run` impede que uma resposta de antes do Voltar ao início apareça. */
let timers: number[] = []
function botSays(chat: 'coach' | 'family', msgs: Omit<Msg, 'id'>[], after = 1400) {
  const run = state.run
  set({ typing: chat })
  timers.push(
    window.setTimeout(() => {
      if (state.run !== run) return
      const key = chat === 'coach' ? 'coachChat' : 'familyChat'
      set({ [key]: [...state[key], ...msgs.map(m)], typing: null } as Partial<State>)
    }, after),
  )
}
const clearTimers = () => {
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
}

const now = () => (state.taskIndex === 1 ? '16:31' : state.taskIndex === 2 ? '10:16' : '19:04')

const theoName = (pick: string | null) => (pick === 'theo-l' ? 'Theo Lima' : 'Theo Almeida')
const splitItems = (pick: string | null) =>
  AUDIO_SPLIT.map((s) => ({
    title: s.athlete === 'theo' ? theoName(pick) : ATHLETES.find((x) => x.id === s.athlete)!.name,
    text: s.text,
  }))

const savedMsg = (): Omit<Msg, 'id'> => ({
  from: 'bot',
  time: now(),
  text: 'Pronto! Guardei 3 registros, um na ficha de cada atleta. O áudio foi apagado, ficou só o texto.',
  link: { title: 'Registros de hoje', sub: 'Os 3 atletas, um por ficha', path: '/turma?filtro=hoje', label: 'Ver registros' },
})

export const store = {
  get: () => state,

  /**
   * O treinador mandou um áudio (ou um texto) no chat. No primeiro envio, o Ginga pergunta qual Theo; na correção,
   * ajusta e guarda.
   */
  send(kind: { audio: number } | { text: string }) {
    // A primeira mensagem de hoje leva o separador "Hoje" (sem ele, ela ficaria debaixo do "9 de dezembro").
    const day = state.coachChat.some((x) => x.day === 'Hoje') ? undefined : 'Hoje'
    const mine = m({ from: 'me', time: now(), day, ...('audio' in kind ? { audio: kind.audio } : { text: kind.text }) })
    set({ coachChat: [...state.coachChat, mine] })
    const markTranscribed = () =>
      set({ coachChat: state.coachChat.map((x) => (x.id === mine.id && x.audio ? { ...x, transcribed: true } : x)) })
    if (state.audioStep === 'fix') {
      window.setTimeout(markTranscribed, 1200)
      botSays('coach', [{ from: 'bot', time: now(), text: 'Ajustei.' }, savedMsg()])
      store.saveNotes()
      return
    }
    if (state.audioStep !== 'idle' && state.audioStep !== 'done') return
    window.setTimeout(markTranscribed, 1200)
    set({ audioStep: 'which' })
    botSays('coach', [
      {
        from: 'bot',
        time: now(),
        text: 'Tenho dois Theo no Sub-11: o Theo Almeida, zagueiro, e o Theo Lima, meia. De qual você falou?',
        choices: [
          { id: 'theo-a', label: 'Theo Almeida' },
          { id: 'theo-l', label: 'Theo Lima' },
        ],
      },
    ])
  },

  /** Toque num botão de resposta, no chat do treinador ou da família. */
  pick(chat: 'coach' | 'family', msgId: string, choice: string) {
    const key = chat === 'coach' ? 'coachChat' : 'familyChat'
    const msgs = state[key]
    if (msgs.find((x) => x.id === msgId)?.picked) return
    set({ [key]: msgs.map((x) => (x.id === msgId ? { ...x, picked: choice } : x)) } as Partial<State>)
    const label = msgs.find((x) => x.id === msgId)?.choices?.find((c) => c.id === choice)?.label ?? ''
    const t = chat === 'coach' ? now() : '11:42'
    set({ [key]: [...state[key], m({ from: 'me', time: t, text: label })] } as Partial<State>)

    if (chat === 'coach') {
      if (choice === 'theo-a' || choice === 'theo-l') {
        set({ theoPick: choice, audioStep: 'confirm' })
        botSays('coach', [
          {
            from: 'bot',
            time: now(),
            text: 'Entendi assim:',
            items: splitItems(choice),
            choices: [
              { id: 'certo', label: 'Está certo' },
              { id: 'corrigir', label: 'Corrigir' },
            ],
          },
        ])
      } else if (choice === 'certo') {
        store.saveNotes()
        botSays('coach', [savedMsg()], 1000)
      } else if (choice === 'corrigir') {
        set({ audioStep: 'fix' })
        botSays('coach', [{ from: 'bot', time: now(), text: 'O que eu errei? Pode mandar outro áudio ou escrever.' }], 900)
      }
      return
    }

    // Família.
    if (choice === 'saber') {
      botSays('family', [
        {
          from: 'bot',
          time: '11:42',
          text: 'Claro. O clube é o responsável pelos dados do Theo e o Ginga IA é a ferramenta que o clube usa para organizar as observações. Os treinadores falam por áudio depois do treino; o áudio vira texto e é apagado na hora. A avaliação só chega a você depois que o treinador e a coordenação revisam. Os dados não são vendidos nem usados para propaganda.',
          choices: [
            { id: 'autorizo', label: 'Autorizo' },
            { id: 'nao', label: 'Não autorizo' },
          ],
        },
      ])
    } else if (choice === 'nao') {
      botSays('family', [
        {
          from: 'bot',
          time: '11:42',
          text: 'Tudo bem, Paula. Nada sobre o Theo será guardado no Ginga, e o treinador conversa com você sobre o semestre do jeito de sempre. Se mudar de ideia, é só responder aqui.',
          choices: [{ id: 'autorizo', label: 'Quero autorizar' }],
        },
      ])
    } else if (choice === 'autorizo') {
      const consent = { ...state.consent, 'theo-a': true }
      const released = state.reviews['theo-a'] === 'aguardando-familia' || state.reviews['theo-a'] === 'liberada'
      set({ consent, reviews: released ? { ...state.reviews, 'theo-a': 'liberada' } : state.reviews })
      botSays('family', [
        { from: 'bot', time: '11:42', text: 'Obrigado, Paula! Autorização registrada. Você pode mudar isso quando quiser, por aqui.' },
        released
          ? {
              from: 'bot',
              time: '11:42',
              text: 'A avaliação do semestre do Theo já foi revisada pelo treinador Marcos e pela coordenação.',
              link: { title: 'Como foi o semestre do Theo', sub: 'Sub-11 · 2º semestre de 2026', path: '/devolutiva/theo-a', label: 'Ver avaliação' },
            }
          : { from: 'bot', time: '11:42', text: 'Assim que a coordenação liberar a avaliação do semestre do Theo, ela chega aqui.' },
      ])
    }
  },

  /** Guarda os 3 registros do áudio de hoje (com o Theo escolhido). */
  saveNotes() {
    const theo = state.theoPick ?? 'theo-a'
    set({
      audioStep: 'done',
      newNotes: AUDIO_SPLIT.map((s) => ({ athlete: s.athlete === 'theo' ? theo : s.athlete, criterion: s.criterion, text: s.text })),
    })
  },

  setGrade(athlete: string, c: CriterionId, g: Grade) {
    set({ grades: { ...state.grades, [athlete]: { ...state.grades[athlete], [c]: g } } })
  },
  setEdit(athlete: string, c: CriterionId, text: string) {
    set({ edits: { ...state.edits, [athlete]: { ...state.edits[athlete], [c]: text } } })
  },
  /** O treinador fecha a avaliação e manda para a coordenação. */
  approve(athlete: string) {
    set({ reviews: { ...state.reviews, [athlete]: 'aprovada' } })
  },
  /**
   * A coordenação libera as avaliações escolhidas: vão para a família se ela já autorizou; se não, ficam esperando a
   * autorização.
   */
  release(ids: string[]) {
    const reviews = { ...state.reviews }
    for (const x of ids) if (reviews[x] === 'aprovada') reviews[x] = state.consent[x] ? 'liberada' : 'aguardando-familia'
    set({ reviews })
    // A Paula já tinha autorizado (modo livre): a avaliação chega no WhatsApp dela agora.
    if (ids.includes('theo-a') && reviews['theo-a'] === 'liberada')
      set({
        familyChat: [
          ...state.familyChat,
          m({
            from: 'bot',
            time: '11:50',
            text: 'A avaliação do semestre do Theo chegou! Ela foi revisada pelo treinador Marcos e pela coordenação.',
            link: { title: 'Como foi o semestre do Theo', sub: 'Sub-11 · 2º semestre de 2026', path: '/devolutiva/theo-a', label: 'Ver avaliação' },
          }),
        ],
      })
  },
  readFamily() {
    set({ familyRead: true })
  },

  /**
   * Começa a tarefa da vez a partir do estado inicial dela: cada tarefa parte do mesmo ponto para todo mundo, mesmo se
   * a anterior não deu certo.
   */
  startTask() {
    const task = TASKS[state.taskIndex]
    if (!task) return
    clearTimers()
    const fresh = initial(state.run)
    const patch: Partial<State> = {
      coachChat: fresh.coachChat,
      familyChat: fresh.familyChat,
      typing: null,
      newNotes: [],
      theoPick: null,
      audioStep: 'idle',
      reviews: fresh.reviews,
      consent: fresh.consent,
      grades: {},
      edits: {},
      familyRead: false,
    }
    if (task.id === 'lembrete') patch.coachChat = [...fresh.coachChat, reminder()]
    if (task.id === 'avaliar') patch.coachChat = [...fresh.coachChat, reviewCall()]
    if (task.id === 'liberar' || task.id === 'familia') {
      patch.grades = { 'theo-a': { ...THEO_GRADES } }
      patch.reviews = { ...fresh.reviews, 'theo-a': task.id === 'liberar' ? 'aprovada' : 'aguardando-familia' }
    }
    set({ ...patch, taskStarted: true, epoch: state.epoch + 1 })
  },
  endTask(status: TaskStatus) {
    const done = TASKS[state.taskIndex]
    if (!done || !state.taskStarted) return
    set({ taskIndex: state.taskIndex + 1, taskStarted: false, taskStatus: { ...state.taskStatus, [done.id]: status } })
  },
  /** "Anterior": volta à tarefa anterior, que recomeça do ponto de partida (o começo automático cuida do resto). */
  prevTask() {
    if (state.taskIndex <= 0 || state.freeMode) return
    clearTimers()
    set({ taskIndex: state.taskIndex - 1, taskStarted: false })
  },
  finishIntro() {
    set({ introDone: true })
  },
  /** Troca quem está com o celular no modo livre (seletor de perfil e paradas do tour). */
  setPersona(persona: Persona) {
    if (state.persona === persona) return
    // Modo livre: quem chega como coordenação ou família encontra o Theo no ponto das tarefas 4 e 5 (a avaliação dele
    // enviada pelo Marcos; para a família, já liberada pela coordenação), para o painel e a devolutiva não ficarem
    // vazios. Só prepara o que ainda está atrás: não volta nada que a pessoa já fez, e não mexe no teste.
    const patch: Partial<State> = { persona }
    if (state.freeMode && persona !== 'treinador') {
      const theo = state.reviews['theo-a']
      const behind = theo === 'rascunho' || theo === 'poucos-registros'
      if (behind) {
        patch.grades = { ...state.grades, 'theo-a': { ...THEO_GRADES, ...state.grades['theo-a'] } }
        patch.reviews = { ...state.reviews, 'theo-a': persona === 'familia' ? 'aguardando-familia' : 'aprovada' }
      } else if (persona === 'familia' && theo === 'aprovada') {
        patch.reviews = { ...state.reviews, 'theo-a': 'aguardando-familia' }
      }
    }
    set(patch)
  },
  enterFreeMode() {
    // Da tela inicial ou do fim das tarefas (o "Fazer um tour pelo app" da tela final); nunca no meio de uma tarefa.
    if (state.taskStarted) return
    clearTimers()
    state = { ...initial(state.run), introDone: true, freeMode: true }
    listeners.forEach((l) => l())
  },
  /** Tour do "Fazer um tour pelo app" (modo livre): o lembrete de hoje entra na conversa, para o tour mostrar o "Abrir o Ginga". */
  tourChat() {
    if (!state.freeMode || state.coachChat.some((x) => x.link?.path === '/hoje')) return
    set({ coachChat: [...state.coachChat, reminder()] })
  },
  exitFreeMode() {
    clearTimers()
    state = { ...initial(state.run + 1), introDone: true }
    listeners.forEach((l) => l())
  },
  reset() {
    clearTimers()
    state = initial(state.run + 1)
    listeners.forEach((l) => l())
  },
}

/** Perfil (treinador, coordenação, família) de quem está com o celular agora. */
/** Quem está com o celular: no modo livre e no tour, o escolhido; no teste, o da tarefa da vez. */
export const currentPersona = (s: State): Persona => (s.freeMode ? s.persona : (TASKS[s.taskIndex]?.persona ?? 'treinador'))

/** Registros do semestre de um atleta, contando os de hoje. */
export const notesCount = (s: State, athlete: string) =>
  (ATHLETES.find((x) => x.id === athlete)?.notes ?? 0) + s.newNotes.filter((n) => n.athlete === athlete).length

/** Dias desde o último registro (0 se ganhou registro hoje). */
export const lastDays = (s: State, athlete: string) =>
  s.newNotes.some((n) => n.athlete === athlete) ? 0 : (ATHLETES.find((x) => x.id === athlete)?.lastDays ?? 0)

export const missingGrades = (s: State, athlete: string) => CRITERIA.filter((c) => !s.grades[athlete]?.[c.id])

/** Nota de um critério: a dada agora no protótipo ou, nas avaliações já fechadas no conteúdo, a do treinador. */
export const gradeOf = (s: State, athlete: string, c: CriterionId): Grade | undefined => s.grades[athlete]?.[c] ?? EVALS[athlete]?.final?.[c]
