import type { TaskId } from '@/app/data'
import { findCard, findText, pause, reveal, settle, sleep, tapEl, waitFor } from './person'

/**
 * Roteiros do Play, um por tarefa: o caminho de quem acerta, no ritmo de uma pessoa. Os elementos são achados pelo
 * texto da tela, nunca pela posição. Faltou algo: o Play para com o aviso.
 */
const text = (t: string) => () => findText(t)
/** Espera o "digitando..." do Ginga passar e a resposta chegar. */
const botAnswer = (t: string) => waitFor(() => findText(t), 5000)

/** Toca no botão de URL da mensagem do Ginga (ex.: "Ver a Sub-11"). */
async function openLink(label: string) {
  await tapEl(text(label), `o botão ${label}`)
  await settle()
  await pause(700)
}

/** O treinador começa na lista de conversas do WhatsApp: abre a do clube dele (a de cima). */
async function openChat() {
  await pause(500)
  await tapEl(() => document.querySelector('.app-root [data-chat-row="home"]'), 'a conversa do clube')
  await settle()
  await pause(500)
}

export const SCRIPTS: Record<TaskId, () => Promise<void>> = {
  // Toca no microfone (já grava, como no WhatsApp atual) → fala uns segundos → enviar → escolhe o Theo zagueiro → Está certo.
  async registrar() {
    await openChat()
    await tapEl(text('Gravar áudio'), 'o microfone')
    // A gravação para e envia sozinha aos 3 s, como para a pessoa: o Play só espera a resposta do Ginga.
    await waitFor(() => findText('Theo Almeida'), 9000)
    await pause(900)
    await tapEl(text('Theo Almeida'), 'o Theo Almeida')
    await botAnswer('Está certo')
    await pause(1600)
    await tapEl(text('Está certo'), 'o Está certo')
    await sleep(1800)
  },
  // Lembrete → Hoje → pendência de quem está sem registro → o primeiro da lista (o Heitor, há mais tempo) → a ficha dele.
  async lembrete() {
    await openChat()
    await pause(1300)
    await openLink('Abrir o Ginga')
    await pause(900)
    await tapEl(() => document.querySelector('.app-root [data-pendencia="sem-registro"]'), 'a pendência de quem está sem registro')
    await settle()
    await pause(1100)
    await tapEl(() => findCard(['Heitor Barbosa'], 'button'), 'o Heitor Barbosa')
    await settle()
    await pause(1200)
    // Rola até o que já foi anotado sobre ele, com o dedo na área livre da tela.
    await reveal(document.querySelector('.app-root [data-screen] section:last-of-type'))
    await pause(1500)
  },
  // Link das avaliações → Theo A. → conceito em cada critério → Enviar para a coordenação.
  async avaliar() {
    await openChat()
    await pause(300)
    await openLink('Ver avaliações')
    await tapEl(() => findCard(['Theo Almeida', 'Zagueiro'], 'button'), 'a avaliação do Theo Almeida')
    await settle()
    await pause(900)
    for (const [criterion, grade] of [
      ['passe', '3'],
      ['decisao', '3'],
      ['posicionamento', '4'],
      ['coragem', '2'],
      ['atitude', '5'],
    ]) {
      await tapEl(() => {
        const box = document.querySelector(`.app-root [data-criterion="${criterion}"]`)
        return box ? box.querySelector<HTMLElement>(`[data-grade="${grade}"]`) : null
      }, `a nota ${grade}`)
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
    await openLink('Ver avaliação')
    await pause(1500)
  },
}
