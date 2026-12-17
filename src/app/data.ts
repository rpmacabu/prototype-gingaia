/**
 * Dados do protótipo do Ginga IA. Tudo fictício: o clube (Serra Azul FC), os adultos (treinador Marcos, coordenadora
 * Renata, a mãe Paula) e os atletas, que aparecem só com o primeiro nome (e a inicial, quando há dois iguais).
 * "Hoje" é terça-feira, 15/12/2026, fim do segundo semestre. A coordenação pediu as avaliações até sexta, 18/12.
 *
 * O conteúdo fica em arquivos na pasta `content/` (ver content/README.md), no estilo do Statamic: JSON para dados e
 * Markdown para as tarefas. O Vite lê tudo na hora do build; não há servidor nem banco, e nada é gravado. Este arquivo
 * só lê esses arquivos, confere os ids (um erro aqui aparece na tela do Vite, com o arquivo e o campo) e exporta as
 * mesmas constantes de antes, para as telas não mudarem. O que muda durante o teste fica na memória (store.ts).
 */
import clube from '../../content/clube.json'
import atletas from '../../content/atletas.json'
import theoA from '../../content/atletas/theo-a.json'
import audio from '../../content/audio-do-treino.json'

// Ids que a lógica do protótipo usa (o store e o Auto mode dependem deles). O conteúdo tem de usar estes.

/** Critérios do modelo do clube. Nomes e ordem vêm de content/clube.json. */
const CRITERION_IDS = ['passe', 'decisao', 'posicionamento', 'coragem', 'atitude'] as const
export type CriterionId = (typeof CRITERION_IDS)[number]

/** Quem está usando o celular em cada tarefa: o treinador, a coordenação ou a família. */
const PERSONAS = ['treinador', 'coordenacao', 'familia'] as const
export type Persona = (typeof PERSONAS)[number]

/** As 5 tarefas, na ordem do teste. O texto vem de content/tarefas/. */
const TASK_IDS = ['registrar', 'lembrete', 'avaliar', 'liberar', 'familia'] as const
export type TaskId = (typeof TASK_IDS)[number]

const REVIEW_STATES = ['rascunho', 'aprovada', 'poucos-registros'] as const

/** Escala do modelo do clube: nota de 1 a 10 por critério. A IA não escolhe: deixa em branco para o treinador. */
export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
export type Grade = (typeof GRADES)[number]

// Conferência do conteúdo: para na hora, com o arquivo e o valor errado.

function check<T extends string | number>(file: string, field: string, value: unknown, allowed: readonly T[]): T {
  if (!allowed.includes(value as T)) {
    throw new Error(`content/${file}: "${field}" = ${JSON.stringify(value)}. Valores aceitos: ${allowed.join(', ')}.`)
  }
  return value as T
}

/** Um valor para cada critério, na ordem dos critérios. */
function byCriterion<V, T>(file: string, field: string, source: Record<string, V>, map: (v: V) => T): Record<CriterionId, T> {
  for (const key of Object.keys(source)) check(file, `${field}.${key}`, key, CRITERION_IDS)
  return Object.fromEntries(
    CRITERION_IDS.map((id) => {
      if (!(id in source)) throw new Error(`content/${file}: falta "${field}.${id}".`)
      return [id, map(source[id])]
    }),
  ) as Record<CriterionId, T>
}

// Clube, turma e pessoas (content/clube.json).

export const CLUB = clube.clube
export const TEAM = clube.turma
export const COACH = clube.treinador
export const COORDINATOR = clube.coordenadora
export const PARENT = clube.responsavel
export const TODAY = clube.hoje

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
export const CRITERIA: readonly { id: CriterionId; label: string }[] = clube.criterios.map((c, i) => ({
  id: check('clube.json', `criterios[${i}].id`, c.id, CRITERION_IDS),
  label: c.nome,
}))
if (CRITERIA.length !== CRITERION_IDS.length) throw new Error(`content/clube.json: "criterios" precisa ter os ${CRITERION_IDS.length} critérios.`)

/** Legenda da escala, como o clube usa na ficha. */
export const GRADE_GUIDE: readonly { range: string; label: string }[] = clube.legendaDaNota.map((g) => ({ range: g.faixa, label: g.nome }))

/** Sem registro há mais de 3 semanas: entra no lembrete antes do treino. */
export const FORGOTTEN_DAYS = clube.diasParaLembrete

/** Treinos do Sub-11 no semestre (ago a dez), para dizer de quantos treinos saíram os registros. */
export const SEMESTER_TRAININGS = clube.treinosNoSemestre

// Atletas (content/atletas.json).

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
  review: (typeof REVIEW_STATES)[number]
}

export const ATHLETES: Athlete[] = atletas.map((x, i) => ({
  id: x.id,
  name: x.nome,
  position: x.posicao,
  notes: x.registros,
  lastDays: x.diasSemRegistro,
  consent: x.familiaAutorizou,
  review: check('atletas.json', `[${i}].avaliacao`, x.avaliacao, REVIEW_STATES),
}))
if (!ATHLETES.some((x) => x.id === 'theo-a')) throw new Error('content/atletas.json: o protótipo precisa do atleta "theo-a".')

export const findAthlete = (id: string | undefined) => ATHLETES.find((x) => x.id === id)

// O Theo A., o único com ficha e avaliação completas (content/atletas/theo-a.json).

/** Notas que o treinador deu ao Theo A. no 1º semestre: aparecem ao lado, para comparar a evolução. */
export const THEO_PREVIOUS: Record<CriterionId, Grade> = byCriterion('atletas/theo-a.json', 'notasDo1oSemestre', theoA.notasDo1oSemestre, (n) =>
  check('atletas/theo-a.json', 'notasDo1oSemestre', n, GRADES),
)

export type Note = { date: string; criterion: CriterionId; text: string }

/**
 * Registros do Theo A. no semestre (o atleta das tarefas 3 e 5). Só texto: o áudio de origem é apagado depois da
 * transcrição.
 */
export const THEO_NOTES: Note[] = theoA.registros.map((r, i) => ({
  date: r.data,
  criterion: check('atletas/theo-a.json', `registros[${i}].criterio`, r.criterio, CRITERION_IDS),
  text: r.texto,
}))

/**
 * Rascunho da avaliação do Theo A., no modelo do clube: um parágrafo por critério, montado a partir dos registros.
 * `from`: as datas dos registros usados (a pessoa vê de onde saiu cada frase).
 */
export const THEO_DRAFT: Record<CriterionId, { text: string; from: string[] }> = byCriterion('atletas/theo-a.json', 'rascunho', theoA.rascunho, (d) => ({
  text: d.texto,
  from: d.deOndeSaiu.map((date) => check('atletas/theo-a.json', 'rascunho.deOndeSaiu', date, THEO_NOTES.map((n) => n.date))),
}))

/** Roteiro curto para o treinador conversar com a família (sai junto com o rascunho). */
export const THEO_TALK: string[] = theoA.conversaComAFamilia

/** Texto da devolutiva para a família, em linguagem de casa (sem termos de comissão técnica). */
export const THEO_FAMILY = {
  evolved: theoA.devolutiva.evoluiu,
  next: theoA.devolutiva.proximoPasso,
  home: theoA.devolutiva.emCasa,
}

// O áudio da tarefa 1 (content/audio-do-treino.json).

/** O que o treinador fala no áudio da tarefa 1 (transcrição) e como o Ginga separa por atleta. */
export const AUDIO_TRANSCRIPT = audio.transcricao

/** `athlete`: o id do atleta, ou "theo", que faz o Ginga perguntar qual dos dois Theos. */
export const AUDIO_SPLIT: { athlete: string; criterion: CriterionId; text: string }[] = audio.porAtleta.map((x, i) => ({
  athlete: check('audio-do-treino.json', `porAtleta[${i}].atleta`, x.atleta, ['theo', ...ATHLETES.map((y) => y.id)]),
  criterion: check('audio-do-treino.json', `porAtleta[${i}].criterio`, x.criterio, CRITERION_IDS),
  text: x.texto,
}))

export const criterionLabel = (id: CriterionId) => CRITERIA.find((c) => c.id === id)!.label

/** Cobertura de registros por turma, para o painel da coordenação, da turma mais nova para a mais velha. */
export const COVERAGE = [
  ...clube.outrasTurmas.map((t) => ({ team: t.turma, coach: t.treinador, athletes: t.atletas, covered: t.comRegistro })),
  { team: TEAM, coach: COACH, athletes: ATHLETES.length, covered: ATHLETES.filter((x) => x.lastDays <= FORGOTTEN_DAYS).length },
].sort((p, q) => Number(p.team.replace(/\D/g, '')) - Number(q.team.replace(/\D/g, '')))

// As tarefas do teste (content/tarefas/*.md, na ordem do número no nome do arquivo).

/**
 * Uma tarefa em Markdown: cabeçalho com `chave: valor` entre as linhas `---`, o cenário em parágrafo, o pedido numa
 * citação (`> `) e, depois, o que for só para quem modera (critério de sucesso), que o protótipo não mostra.
 */
function parseTask(file: string, raw: string) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) throw new Error(`content/tarefas/${file}: falta o cabeçalho entre as linhas ---.`)
  const meta = Object.fromEntries(
    match[1]
      .split('\n')
      .filter((line) => line.trim())
      .map((line) => {
        const at = line.indexOf(':')
        return [line.slice(0, at).trim(), line.slice(at + 1).trim()]
      }),
  )
  const body = match[2].split(/\n## /)[0]
  const blocks = body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  const scenario = blocks.filter((b) => !b.startsWith('>')).join('\n\n')
  const ask = blocks
    .filter((b) => b.startsWith('>'))
    .map((b) => b.replace(/^>\s?/gm, ''))
    .join('\n\n')
  if (!scenario || !ask) throw new Error(`content/tarefas/${file}: precisa de um parágrafo de cenário e do pedido numa linha começando com "> ".`)
  return {
    id: check(`tarefas/${file}`, 'id', meta.id, TASK_IDS),
    persona: check(`tarefas/${file}`, 'perfil', meta.perfil, PERSONAS),
    title: meta.titulo ?? '',
    scenario,
    ask,
  }
}

const taskFiles = import.meta.glob<string>('../../content/tarefas/*.md', { query: '?raw', import: 'default', eager: true })

/**
 * Tarefas do teste, uma por vez (painel de tarefas). Cenário curto + pedido, sem as palavras dos botões, para não dar
 * a dica do caminho. Cada tarefa diz quem está com o celular (`persona`). O critério de sucesso de cada uma (para quem
 * modera) e a hipótese que ela testa (H1 a H5) ficam no próprio arquivo .md.
 */
export const TASKS = Object.entries(taskFiles)
  .map(([path, raw]) => ({ file: path.split('/').pop()!, raw }))
  .sort((p, q) => parseInt(p.file) - parseInt(q.file))
  .map(({ file, raw }) => parseTask(file, raw))
if (TASKS.map((t) => t.id).join() !== TASK_IDS.join()) {
  throw new Error(`content/tarefas: precisa das tarefas ${TASK_IDS.join(', ')}, nessa ordem (o número no começo do nome do arquivo).`)
}
