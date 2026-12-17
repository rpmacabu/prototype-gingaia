import { useEffect, useSyncExternalStore } from 'react'

/**
 * Modo automático ("Auto mode", para apresentar): depois do "Começar", o card troca Pular / Terminei por "Play", e o
 * celular faz a tarefa sozinho. Liga e desliga com Shift+D (fora de campos de texto) ou com ?demo=1 no endereço; fica
 * salvo no navegador. Fora dele, nada muda para quem participa do teste.
 */
const KEY = 'gingaia:demo'
const read = () => {
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}
let on = read() || new URLSearchParams(location.search).get('demo') === '1'
const listeners = new Set<() => void>()
export function setDemo(value: boolean) {
  on = value
  try {
    localStorage.setItem(KEY, value ? 'on' : 'off')
  } catch {
    /* sem storage: vale só nesta aba */
  }
  listeners.forEach((l) => l())
}
if (on) setDemo(true)

export const useDemo = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => on,
  )

/** Shift+D liga e desliga (não vale digitando num campo). */
export function useDemoShortcut() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.code !== 'KeyD') return
      if ((e.target as Element | null)?.closest?.('input, textarea, [contenteditable="true"]')) return
      e.preventDefault()
      setDemo(!on)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** O Play tocando: o card mostra o carregando e o celular não aceita o mouse da pessoa. */
let playing = false
const playListeners = new Set<() => void>()
export function setPlaying(value: boolean) {
  playing = value
  playListeners.forEach((l) => l())
}
export const usePlaying = () =>
  useSyncExternalStore(
    (l) => (playListeners.add(l), () => playListeners.delete(l)),
    () => playing,
  )
