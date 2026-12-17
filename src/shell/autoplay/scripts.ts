import type { TaskId } from '@/app/data'
import { findCard, findText, pause, settle, sleep, tapEl, waitFor } from './person'

/**
 * Roteiros do Play, um por tarefa: o caminho de quem acerta, no ritmo de uma pessoa. Os elementos são achados pelo
 * texto da tela, nunca pela posição. Faltou algo: o Play para com o aviso.
 */
const text = (t: string) => () => findText(t)
/** Espera o "digitando..." do Ginga passar e a resposta chegar. */
const botAnswer = (t: string) => waitFor(() => findText(t), 5000)

async function openLink(title: string) {
  await tapEl(() => findCard([title, 'ginga.app'], 'button'), `o link ${title}`)
  await settle()
  await pause(700)
}

export const SCRIPTS: Record<TaskId, () => Promise<void>> = {
  // Microfone → grava uns segundos → envia → escolhe o Theo zagueiro → Está certo.
  async registrar() {
    await pause(500)
    await tapEl(text('Gravar áudio'), 'o microfone')
    await sleep(3500)
    await tapEl(text('Enviar áudio'), 'o botão de enviar o áudio')
    await botAnswer('Theo A. · zagueiro')
    await pause(900)
    await tapEl(text('Theo A. · zagueiro'), 'o Theo A.')
    await botAnswer('Está certo')
    await pause(1600)
    await tapEl(text('Está certo'), 'o Está certo')
    await sleep(1800)
  },
  // Lê o lembrete e abre a turma, onde aparecem os atletas sem registro.
  async lembrete() {
    await pause(1800)
    await openLink('Sub-11 · Serra Azul FC')
    await pause(1500)
  },
  // Link das avaliações → Theo A. → conceito em cada critério → Enviar para a coordenação.
  async avaliar() {
    await pause(800)
    await openLink('Avaliações do semestre')
    await tapEl(() => findCard(['Theo A.', 'Zagueiro'], 'button'), 'a avaliação do Theo A.')
    await settle()
    await pause(900)
    for (const [criterion, grade] of [
      ['passe', 'Adequado'],
      ['decisao', 'Adequado'],
      ['posicionamento', 'Destaque'],
      ['coragem', 'Em desenvolvimento'],
      ['atitude', 'Destaque'],
    ]) {
      await tapEl(() => {
        const box = document.querySelector(`.app-root [data-criterion="${criterion}"]`)
        return box ? findText(grade, box) : null
      }, `o conceito ${grade}`)
      await pause(400)
    }
    await tapEl(text('Enviar para a coordenação'), 'o botão Enviar para a coordenação')
    await sleep(1200)
  },
  // Marcar todas → Liberar para as famílias → Liberar.
  async liberar() {
    await pause(900)
    await tapEl(text('Marcar todas'), 'o Marcar todas')
    await pause(600)
    await tapEl(() => findCard(['Liberar para as famílias'], 'button'), 'o botão Liberar para as famílias')
    await waitFor(() => document.querySelector('.app-root [data-slot="drawer-content"]'), 2000)
    await pause(1200)
    await tapEl(text('Liberar'), 'o botão Liberar')
    await sleep(1000)
  },
  // Autorizo → link da avaliação.
  async familia() {
    await pause(2000)
    await tapEl(text('Autorizo'), 'o Autorizo')
    await botAnswer('Como foi o semestre do Theo')
    await pause(1200)
    await openLink('Como foi o semestre do Theo')
    await pause(1500)
  },
}
