import { useSyncExternalStore } from 'react'

/**
 * Modo automático ("Auto mode", para apresentar): cada tarefa do card ganha o "Play" no lugar do Próxima tarefa, e o
 * celular faz a tarefa sozinho. Liga só com ?demo=1 no endereço. Fora dele, nada muda para quem participa do teste.
 */
// Só pelo endereço (?demo=1): o atalho Shift+D saiu (pedido do Rafael, 18/12) e nada fica salvo de uma visita para outra.
const on = new URLSearchParams(location.search).get('demo') === '1'
const listeners = new Set<() => void>()

export const useDemo = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => on,
  )

/** O Play tocando: o card mostra o carregando e o celular não aceita o mouse da pessoa. */
let playing = false
const playListeners = new Set<() => void>()
export function setPlaying(value: boolean) {
  playing = value
  playListeners.forEach((l) => l())
}
export const isPlaying = () => playing
export const usePlaying = () =>
  useSyncExternalStore(
    (l) => (playListeners.add(l), () => playListeners.delete(l)),
    () => playing,
  )
