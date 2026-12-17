/**
 * Dados do protótipo do Ginga IA. Tudo fictício: o clube (Serra Azul FC), os adultos (treinador Marcos, coordenadora
 * Renata, a mãe Paula) e os atletas, que aparecem só com o primeiro nome (e a inicial, quando há dois iguais).
 * "Hoje" é terça-feira, 15/12/2026, fim do segundo semestre. A coordenação pediu as avaliações até sexta, 18/12.
 */

export const CLUB = 'Serra Azul FC'
export const TEAM = 'Sub-11'
export const COACH = 'Marcos'
export const COORDINATOR = 'Renata'
export const PARENT = 'Paula'
export const TODAY = 'Terça, 15 de dezembro'

/** Quem está usando o celular em cada tarefa: o treinador, a coordenação ou a família. */
export type Persona = 'treinador' | 'coordenacao' | 'familia'

/** Tela de partida de cada perfil. */
export const PERSONA_HOME: Record<Persona, string> = {
  treinador: '/',
  coordenacao: '/coordenacao',
  familia: '/familia',
}

export const PERSONA_LABEL: Record<Persona, string> = {
  treinador: `Treinador (${COACH})`,
  coordenacao: `Coordenação (${COORDINATOR})`,
  familia: `Família (${PARENT}, mãe do Theo)`,
}

/**
 * Critérios do modelo de avaliação do clube (o Serra Azul já usava esse modelo em papel). O Ginga organiza os registros
 * nesses critérios; não inventa categorias próprias. A nota de cada critério é dada pelo treinador.
 */
export const CRITERIA = [
  { id: 'passe', label: 'Domínio e passe' },
  { id: 'decisao', label: 'Tomada de decisão' },
  { id: 'posicionamento', label: 'Posicionamento sem a bola' },
  { id: 'coragem', label: 'Coragem e disputa' },
  { id: 'atitude', label: 'Atitude no treino e no grupo' },
] as const
export type CriterionId = (typeof CRITERIA)[number]['id']

/** Escala do modelo do clube: nota de 1 a 10 por critério. A IA não escolhe: deixa em branco para o treinador. */
export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
export type Grade = (typeof GRADES)[number]

/** Legenda da escala, como o clube usa na ficha. */
export const GRADE_GUIDE = [
  { range: '1 a 4', label: 'Em desenvolvimento' },
  { range: '5 a 7', label: 'Adequado para a idade' },
  { range: '8 a 10', label: 'Destaque' },
] as const

/** Notas que o treinador deu ao Theo A. no 1º semestre: aparecem ao lado, para comparar a evolução. */
export const THEO_PREVIOUS: Record<CriterionId, Grade> = {
  passe: 5,
  decisao: 4,
  posicionamento: 7,
  coragem: 4,
  atitude: 8,
}

export type Athlete = {
  id: string
  name: string
  position: string
  /** Registros no semestre (antes do treino de hoje). */
  notes: number
  /** Dias desde o último registro. */
  lastDays: number
  /** Família autorizou o uso dos dados (consentimento do responsável). */
  consent: boolean
  /** Situação da avaliação do semestre no começo do protótipo. */
  review: 'rascunho' | 'aprovada' | 'poucos-registros'
}

const a = (x: Athlete) => x

export const ATHLETES: Athlete[] = [
  a({ id: 'theo-a', name: 'Theo A.', position: 'Zagueiro', notes: 9, lastDays: 6, consent: false, review: 'rascunho' }),
  a({ id: 'theo-l', name: 'Theo L.', position: 'Meia', notes: 7, lastDays: 6, consent: true, review: 'aprovada' }),
  a({ id: 'davi', name: 'Davi', position: 'Volante', notes: 11, lastDays: 6, consent: true, review: 'aprovada' }),
  a({ id: 'gael', name: 'Gael', position: 'Lateral', notes: 8, lastDays: 13, consent: true, review: 'aprovada' }),
  a({ id: 'miguel', name: 'Miguel', position: 'Atacante', notes: 10, lastDays: 6, consent: true, review: 'aprovada' }),
  a({ id: 'arthur', name: 'Arthur', position: 'Goleiro', notes: 6, lastDays: 8, consent: true, review: 'aprovada' }),
  a({ id: 'lucas', name: 'Lucas', position: 'Meia', notes: 7, lastDays: 8, consent: true, review: 'rascunho' }),
  a({ id: 'bernardo', name: 'Bernardo', position: 'Zagueiro', notes: 6, lastDays: 13, consent: true, review: 'aprovada' }),
  a({ id: 'pedro', name: 'Pedro', position: 'Lateral', notes: 5, lastDays: 15, consent: true, review: 'rascunho' }),
  a({ id: 'enzo', name: 'Enzo', position: 'Atacante', notes: 8, lastDays: 6, consent: true, review: 'aprovada' }),
  a({ id: 'ravi', name: 'Ravi', position: 'Volante', notes: 5, lastDays: 20, consent: true, review: 'rascunho' }),
  a({ id: 'joaquim', name: 'Joaquim', position: 'Meia', notes: 6, lastDays: 8, consent: true, review: 'aprovada' }),
  a({ id: 'heitor', name: 'Heitor', position: 'Lateral', notes: 2, lastDays: 27, consent: true, review: 'poucos-registros' }),
  a({ id: 'samuel', name: 'Samuel', position: 'Goleiro', notes: 3, lastDays: 24, consent: true, review: 'poucos-registros' }),
  a({ id: 'benicio', name: 'Benício', position: 'Atacante', notes: 3, lastDays: 22, consent: false, review: 'rascunho' }),
  a({ id: 'gabriel', name: 'Gabriel', position: 'Zagueiro', notes: 6, lastDays: 13, consent: true, review: 'rascunho' }),
]

export const findAthlete = (id: string | undefined) => ATHLETES.find((x) => x.id === id)

/** Sem registro há mais de 3 semanas: entra no lembrete antes do treino. */
export const FORGOTTEN_DAYS = 21

/** Treinos do Sub-11 no semestre (ago a dez), para dizer de quantos treinos saíram os registros. */
export const SEMESTER_TRAININGS = 34

export type Note = { date: string; criterion: CriterionId; text: string }

/**
 * Registros do Theo A. no semestre (o atleta das tarefas 3 e 5). Só texto: o áudio de origem é apagado depois da
 * transcrição.
 */
export const THEO_NOTES: Note[] = [
  { date: '19/08', criterion: 'passe', text: 'Domínio de direita ainda sai longe do corpo quando vem forte.' },
  { date: '02/09', criterion: 'posicionamento', text: 'Ficou bem na sobra, cobrindo o lateral duas vezes.' },
  { date: '16/09', criterion: 'atitude', text: 'Chegou cedo e ajudou a montar os cones. Puxou o aquecimento.' },
  { date: '30/09', criterion: 'coragem', text: 'Não foi na dividida pelo alto no escanteio.' },
  { date: '14/10', criterion: 'passe', text: 'Saída de bola com a esquerda melhorou, errou só um passe curto.' },
  { date: '28/10', criterion: 'decisao', text: 'Tentou driblar na frente da área duas vezes em vez de tocar.' },
  { date: '11/11', criterion: 'posicionamento', text: 'Linha de quatro mais alinhada, ele que organizou.' },
  { date: '25/11', criterion: 'decisao', text: 'Já toca rápido quando é pressionado. Não tentou drible na saída.' },
  { date: '09/12', criterion: 'coragem', text: 'Evitou a disputa pelo alto de novo, mas ganhou as rasteiras.' },
]

/**
 * Rascunho da avaliação do Theo A., no modelo do clube: um parágrafo por critério, montado a partir dos registros.
 * `from`: as datas dos registros usados (a pessoa vê de onde saiu cada frase).
 */
export const THEO_DRAFT: Record<CriterionId, { text: string; from: string[] }> = {
  passe: {
    text: 'Começou o semestre com o domínio de direita longe do corpo. Em outubro a saída de bola com a esquerda melhorou e os erros de passe curto ficaram raros.',
    from: ['19/08', '14/10'],
  },
  decisao: {
    text: 'Em outubro ainda tentava driblar perto da própria área. Em novembro passou a tocar rápido quando pressionado.',
    from: ['28/10', '25/11'],
  },
  posicionamento: {
    text: 'É quem organiza a linha de defesa. Faz bem a cobertura do lateral e ajuda a manter a linha alinhada.',
    from: ['02/09', '11/11'],
  },
  coragem: {
    text: 'Ganha as disputas no chão, mas evita a bola pelo alto. Apareceu em setembro e de novo em dezembro.',
    from: ['30/09', '09/12'],
  },
  atitude: {
    text: 'Chega cedo, ajuda na organização e puxa o aquecimento. Tem atitude de liderança no grupo.',
    from: ['16/09'],
  },
}

/** Roteiro curto para o treinador conversar com a família (sai junto com o rascunho). */
export const THEO_TALK = [
  'Comece pelo que evoluiu: a saída de bola com a esquerda e a decisão de tocar rápido.',
  'Um ponto para trabalhar: a disputa pelo alto. Diga que é comum nessa idade e que vai ser treinada.',
  'Pergunte à família se o Theo comenta algo sobre bola alta ou se teve algum susto.',
]

/** Texto da devolutiva para a família, em linguagem de casa (sem termos de comissão técnica). */
export const THEO_FAMILY = {
  evolved: [
    'Está saindo com a bola pela esquerda com muito mais segurança do que em agosto.',
    'Aprendeu a passar a bola rápido quando o adversário chega perto.',
    'É quem organiza a defesa e ajuda os colegas no treino.',
  ],
  next: ['Ganhar confiança nas bolas pelo alto. Vamos treinar isso com calma no próximo semestre.'],
  home: 'Elogie a liderança dele no grupo. Se ele comentar algo sobre bola alta, vale contar ao treinador.',
}

/** O que o treinador fala no áudio da tarefa 1 (transcrição) e como o Ginga separa por atleta. */
export const AUDIO_TRANSCRIPT =
  'Treino de hoje do sub-11. O Davi errou bastante passe de primeira, mas não desistiu, continuou pedindo a bola. O Gael fez dois desarmes muito bem colocados, chegou na hora certa. E o Theo de novo fugiu da dividida pelo alto no escanteio.'

export const AUDIO_SPLIT: { athlete: string; criterion: CriterionId; text: string }[] = [
  { athlete: 'davi', criterion: 'passe', text: 'Errou passes de primeira, mas continuou pedindo a bola.' },
  { athlete: 'gael', criterion: 'posicionamento', text: 'Dois desarmes bem colocados, chegou na hora certa.' },
  { athlete: 'theo', criterion: 'coragem', text: 'Fugiu da dividida pelo alto no escanteio, de novo.' },
]

export const criterionLabel = (id: CriterionId) => CRITERIA.find((c) => c.id === id)!.label

/** Cobertura de registros por turma, para o painel da coordenação. */
export const COVERAGE = [
  { team: 'Sub-9', coach: 'Carla', athletes: 18, covered: 15 },
  { team: 'Sub-11', coach: COACH, athletes: ATHLETES.length, covered: ATHLETES.filter((x) => x.lastDays <= FORGOTTEN_DAYS).length },
  { team: 'Sub-13', coach: 'Diogo', athletes: 20, covered: 12 },
]

/**
 * Tarefas do teste, uma por vez (painel de tarefas). Cenário curto + pedido, sem as palavras dos botões, para não dar
 * a dica do caminho. Cada tarefa diz quem está com o celular (`persona`).
 * Critério de sucesso (para quem modera): 1 = áudio mandado, o Theo certo escolhido (o zagueiro) e o registro
 * confirmado; 2 = dizer Heitor, Samuel e Benício; 3 = as 5 notas escolhidas e a avaliação do Theo A. enviada à
 * coordenação; 4 = só as avaliações aprovadas liberadas (as em rascunho ficam); 5 = autorizar e abrir a avaliação do Theo.
 * Cada uma testa uma hipótese do plano de janeiro (H1 a H5).
 */
export const TASKS = [
  {
    id: 'registrar',
    persona: 'treinador' as Persona,
    title: 'Depois do treino',
    scenario:
      'Você treina o Sub-11 e o treino acabou agora. Você viu três coisas: o Davi errou muitos passes de primeira, o Gael fez dois bons desarmes e o Theo, zagueiro, fugiu da bola alta.',
    ask: 'Anote essas três observações para não esquecer. Use o celular para isso.',
  },
  {
    id: 'lembrete',
    persona: 'treinador' as Persona,
    title: 'Antes do treino',
    scenario: 'Falta uma hora para o treino. Você quer dar atenção a quem tem ficado de fora das suas anotações.',
    ask: 'Descubra quais atletas estão há mais tempo sem nenhuma anotação. Diga os nomes em voz alta.',
  },
  {
    id: 'avaliar',
    persona: 'treinador' as Persona,
    title: 'Fim de semestre',
    scenario: 'É fim de semestre. A coordenação pediu a avaliação de cada atleta até sexta.',
    ask: 'Faça a avaliação do Theo, o zagueiro, e entregue para a coordenação.',
  },
  {
    id: 'liberar',
    persona: 'coordenacao' as Persona,
    title: 'Coordenação',
    scenario: 'Agora imagine que você coordena a base do clube. O treinador do Sub-11 já terminou algumas avaliações.',
    ask: 'Mande para as famílias só as avaliações que o treinador já terminou.',
  },
  {
    id: 'familia',
    persona: 'familia' as Persona,
    title: 'Família',
    scenario: 'Agora imagine que você é responsável pelo Theo, atleta do Sub-11. O clube mandou uma mensagem para você.',
    ask: 'Responda à mensagem e descubra como foi o semestre do Theo.',
  },
] as const

export type TaskId = (typeof TASKS)[number]['id']
