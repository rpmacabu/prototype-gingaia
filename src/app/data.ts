/**
 * Dados do protótipo do Ginga IA. Tudo fictício: o clube (Serra Azul FC), os adultos (treinador Marcos, coordenador
 * Renato, a mãe Paula) e os atletas, que aparecem só com o primeiro nome (e a inicial, quando há dois iguais).
 * "Hoje" é terça-feira, 15/12/2026, fim do segundo semestre. A coordenação pediu as avaliações até sexta, 18/12.
 *
 * O conteúdo fica em arquivos na pasta `content/` (ver content/README.md), no estilo do Statamic: JSON para dados e
 * Markdown para as tarefas. O Vite lê tudo na hora do build; não há servidor nem banco, e nada é gravado. Este arquivo
 * só lê esses arquivos, confere os ids (um erro aqui aparece na tela do Vite, com o arquivo e o campo) e exporta as
 * mesmas constantes de antes, para as telas não mudarem. O que muda durante o teste fica na memória (store.ts).
 */
import clube from '../../content/clube.json'
import clubes from '../../content/clubes.json'
import atletas from '../../content/atletas.json'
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

/** Escala do modelo do clube: nota de 1 a 5 por critério. A IA não escolhe: deixa em branco para o treinador. */
export const GRADES = [1, 2, 3, 4, 5] as const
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

// Os clubes (content/clubes.json): o mesmo produto com a marca de cada um (white label). Os dados são os mesmos.

const CREST_STYLES = ['listras', 'faixa', 'diagonal'] as const
/** Tons da escala de cor de cada clube (50 o mais claro, 950 o mais escuro), gerada a partir da cor base. */
export const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const
export type Club = { id: string; name: string; color: string; crest: (typeof CREST_STYLES)[number]; palette: Record<(typeof SHADES)[number], string> }
export const CLUBS: Club[] = clubes.map((c, i) => ({
  id: c.id,
  name: c.nome,
  color: c.cor,
  crest: check('clubes.json', `[${i}].escudo`, c.escudo, CREST_STYLES),
  palette: Object.fromEntries(
    SHADES.map((k) => {
      const v = (c.paleta as Record<string, string>)[k]
      if (!/^#[0-9A-Fa-f]{6}$/.test(v ?? '')) throw new Error(`content/clubes.json: [${i}].paleta.${k} precisa ser uma cor como #1D4ED8.`)
      return [k, v]
    }),
  ) as Club['palette'],
}))
if (CLUBS.length === 0) throw new Error('content/clubes.json: precisa de pelo menos um clube.')

// Turma e pessoas (content/clube.json).

/** Nome do produto, provisório até janeiro: trocar só aqui. */
export const PRODUCT_NAME = 'Ginga IA'

export const TEAM = clube.turma
export const COACH = clube.treinador
/** Nome completo e foto do treinador (menu do site, aba Você e áudios no WhatsApp). */
export const COACH_FULL = clube.treinadorNomeCompleto
export const COACH_PHOTO = clube.fotoDoTreinador
export const COORDINATOR = clube.coordenador
export const PARENT = clube.responsavel
export const TODAY = clube.hoje
/** Data de hoje no protótipo (AAAA-MM-DD), a mesma que conta os dias desde o último registro. */
export const TODAY_ISO = clube.dataDeHoje
/** Prazo da coordenação para as avaliações do semestre. */
export const REVIEW_DEADLINE = clube.prazoDasAvaliacoes
/** As outras turmas do treinador (inventadas, com pendências inventadas): aparecem na página Hoje, mas só a Sub-11 abre. */
export type OtherAthlete = { name: string; position: string; days?: number }
export const COACH_OTHER_TEAMS = clube.outrasTurmasDoTreinador.map((t) => {
  const list = (xs: { nome: string; posicao: string; dias?: number }[]): OtherAthlete[] => xs.map((x) => ({ name: x.nome, position: x.posicao, days: x.dias }))
  return {
    team: t.turma,
    athletes: t.atletas,
    closed: t.avaliacoesFechadas,
    /** Pendências inventadas, com atletas fictícios (só primeiro nome): somam nas Pendências da página Hoje. */
    pending: { drafts: list(t.emRascunho), forgotten: list(t.semRegistro), noConsent: list(t.semAutorizacao) },
  }
})
export type PendingKind = 'drafts' | 'forgotten' | 'noConsent'

/** Tela de partida de cada perfil. */
export const PERSONA_HOME: Record<Persona, string> = {
  treinador: '/',
  coordenacao: '/coordenacao',
  familia: '/familia',
}

/** Quem está com o celular em cada tarefa, no selo do card ("Você é ..."). */
export const PERSONA_ACTOR: Record<Persona, string> = {
  treinador: `Você é ${COACH}, treinador`,
  coordenacao: `Você é ${COORDINATOR}, coordenador`,
  familia: `Você é ${PARENT}, mãe do Theo`,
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

// Atletas (content/atletas.json) e a avaliação de cada um (content/atletas/<id>.json).

export type Note = { date: string; criterion: CriterionId; text: string }

/** O que cada atleta tem no semestre: registros, rascunho, notas e, no Theo A., a devolutiva para a família. */
export type AthleteEval = {
  /** Notas do 1º semestre: aparecem ao lado, para comparar a evolução. */
  previous: Record<CriterionId, Grade>
  /** Notas do 2º semestre já dadas pelo treinador (avaliações já fechadas). */
  final?: Record<CriterionId, Grade>
  /** Registros do semestre, do mais antigo ao mais novo. Só texto: o áudio é apagado depois da transcrição. */
  notes: Note[]
  /**
   * Rascunho no modelo do clube: um parágrafo por critério, montado a partir dos registros. `from`: as datas dos
   * registros usados (a pessoa vê de onde saiu cada frase). Sem rascunho: poucos registros para avaliar.
   */
  draft?: Record<CriterionId, { text: string; from: string[] }>
  /** Roteiro curto para o treinador conversar com a família. */
  talk: string[]
  /** Devolutiva para a família, em linguagem de casa (só no Theo A., o atleta da tarefa 5). */
  family?: { evolved: string[]; next: string[]; home: string }
}

type RawEval = {
  notasDo1oSemestre: Record<string, number>
  notasDo2oSemestre?: Record<string, number>
  registros: { data: string; criterio: string; texto: string }[]
  rascunho?: Record<string, { texto: string; deOndeSaiu: string[] }>
  conversaComAFamilia?: string[]
  devolutiva?: { evoluiu: string[]; proximoPasso: string[]; emCasa: string }
}

const evalFiles = import.meta.glob<RawEval>('../../content/atletas/*.json', { import: 'default', eager: true })

function readEval(id: string): AthleteEval {
  const file = `atletas/${id}.json`
  const raw = Object.entries(evalFiles).find(([path]) => path.endsWith(`/${id}.json`))?.[1]
  if (!raw) throw new Error(`content/${file}: falta o arquivo do atleta "${id}".`)
  const grades = (field: string, g: Record<string, number>) => byCriterion(file, field, g, (n) => check(file, field, n, GRADES))
  const notes = raw.registros.map((r, i) => ({ date: r.data, criterion: check(file, `registros[${i}].criterio`, r.criterio, CRITERION_IDS), text: r.texto }))
  return {
    previous: grades('notasDo1oSemestre', raw.notasDo1oSemestre),
    final: raw.notasDo2oSemestre && grades('notasDo2oSemestre', raw.notasDo2oSemestre),
    notes,
    draft:
      raw.rascunho &&
      byCriterion(file, 'rascunho', raw.rascunho, (d) => ({
        text: d.texto,
        from: d.deOndeSaiu.map((date) => check(file, 'rascunho.deOndeSaiu', date, notes.map((n) => n.date))),
      })),
    talk: raw.conversaComAFamilia ?? [],
    family: raw.devolutiva && { evolved: raw.devolutiva.evoluiu, next: raw.devolutiva.proximoPasso, home: raw.devolutiva.emCasa },
  }
}

/** "Hoje" no protótipo (content/clube.json), para contar os dias desde o último registro. */
const TODAY_DATE = new Date(`${clube.dataDeHoje}T12:00:00`)
const daysSince = (ddmm: string) => {
  const [d, m] = ddmm.split('/').map(Number)
  return Math.round((TODAY_DATE.getTime() - new Date(TODAY_DATE.getFullYear(), m - 1, d, 12).getTime()) / 86_400_000)
}

export type Athlete = {
  id: string
  /** Primeiro nome (a fala do treinador e o WhatsApp usam só ele). */
  name: string
  /** Nome e sobrenome, do cadastro do clube (as páginas do Ginga usam este, como no elenco do Byga). */
  fullName: string
  position: string
  /** Registros no semestre (antes do treino de hoje): os do arquivo do atleta. */
  notes: number
  /** Dias desde o último registro, contados até "hoje". */
  lastDays: number
  /** Família autorizou o uso dos dados (consentimento do responsável). */
  consent: boolean
  /** Situação da avaliação do semestre no começo do protótipo. */
  review: (typeof REVIEW_STATES)[number]
  /** Foto (caminho em public/). Sem foto, o avatar mostra a inicial. */
  photo?: string
  /** Cadastro do clube (inventado): camisa, ano de nascimento, pé, altura e peso da última medição, desde quando está no clube. */
  profile?: AthleteProfile
}

export type AthleteProfile = {
  number: number
  born: number
  foot: string
  heightCm: number
  weightKg: number
  measuredOn: string
  since: string
}

/** A avaliação de cada atleta, pelo id. */
export const EVALS: Record<string, AthleteEval> = Object.fromEntries(atletas.map((x) => [x.id, readEval(x.id)]))

export const ATHLETES: Athlete[] = atletas.map((x, i) => {
  const e = EVALS[x.id]
  const review = check('atletas.json', `[${i}].avaliacao`, x.avaliacao, REVIEW_STATES)
  if (review === 'aprovada' && !e.final) throw new Error(`content/atletas/${x.id}.json: avaliação aprovada precisa de "notasDo2oSemestre".`)
  if (review === 'rascunho' && !e.draft) throw new Error(`content/atletas/${x.id}.json: avaliação em rascunho precisa de "rascunho".`)
  return {
    id: x.id,
    name: x.nome,
    fullName: `${x.nome} ${x.sobrenome}`,
    position: x.posicao,
    notes: e.notes.length,
    lastDays: e.notes.length ? daysSince(e.notes[e.notes.length - 1].date) : 999,
    consent: x.familiaAutorizou,
    review,
    photo: 'foto' in x ? (x.foto as string) : undefined,
    profile:
      'camisa' in x
        ? {
            number: x.camisa as number,
            born: x.nascimento as number,
            foot: x.pe as string,
            heightCm: x.alturaCm as number,
            weightKg: x.pesoKg as number,
            measuredOn: x.medidoEm as string,
            since: x.noClubeDesde as string,
          }
        : undefined,
  }
})
if (!ATHLETES.some((x) => x.id === 'theo-a')) throw new Error('content/atletas.json: o protótipo precisa do atleta "theo-a".')
if (!EVALS['theo-a'].family) throw new Error('content/atletas/theo-a.json: o Theo A. precisa da "devolutiva" (tarefa 5).')

export const findAthlete = (id: string | undefined) => ATHLETES.find((x) => x.id === id)

// O Theo A., o atleta das tarefas 3 e 5 (atalhos para as telas e o estado das tarefas).

export const THEO_PREVIOUS = EVALS['theo-a'].previous
export const THEO_NOTES = EVALS['theo-a'].notes
export const THEO_DRAFT = EVALS['theo-a'].draft!
export const THEO_TALK = EVALS['theo-a'].talk
export const THEO_FAMILY = EVALS['theo-a'].family!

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
const ALL_TASKS = Object.entries(taskFiles)
  .map(([path, raw]) => ({ file: path.split('/').pop()!, raw }))
  .sort((p, q) => parseInt(p.file) - parseInt(q.file))
  .map(({ file, raw }) => parseTask(file, raw))
if (ALL_TASKS.map((t) => t.id).join() !== TASK_IDS.join()) {
  throw new Error(`content/tarefas: precisa das tarefas ${TASK_IDS.join(', ')}, nessa ordem (o número no começo do nome do arquivo).`)
}
/** As 5 tarefas: 1 a 3 do treinador, 4 da coordenação e 5 da família (decisão do Rafael, 18/12, opção A). */
export const TASKS = ALL_TASKS
