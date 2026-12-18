import { useSyncExternalStore } from 'react'
import { CLUBS, type Club } from './data'

/**
 * Clube da vez (white label): o mesmo produto com o nome, o escudo e a cor de cada clube. `home` é o que a pessoa
 * escolheu na tela inicial (fica guardado no navegador: nas próximas visitas o app abre direto); `current` é o
 * da conversa e do site (o escolhido, ou o primeiro antes da escolha). Para trocar, só pela tela inicial. Fica fora do
 * estado do teste: o "Voltar ao início" e o começo de cada tarefa não mudam o clube.
 */
const KEY = 'gingaia:clube'

const find = (id: string | null) => CLUBS.find((c) => c.id === id)

let home: Club | null = (() => {
  try {
    return find(localStorage.getItem(KEY)) ?? null
  } catch {
    return null
  }
})()
let snapshot = { home, current: home ?? CLUBS[0] }

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Clube escolhido numa visita anterior, para vir marcado na tela inicial. */
export const currentHomeClubId = () => home?.id ?? null

/** Já escolheu um clube numa visita anterior (com ?demo=1, o app pula a tela inicial). */
export const hasHomeClub = () => home !== null

/** Escolha na tela inicial: vira o clube da pessoa (primeiro na lista de conversas) e o da vez. */
export function chooseClub(id: string) {
  const club = find(id) ?? CLUBS[0]
  home = club
  snapshot = { home, current: club }
  try {
    localStorage.setItem(KEY, club.id)
  } catch {
    // Sem localStorage (navegação privada): vale só nesta visita.
  }
  emit()
}

/** Zera o protótipo: esquece o clube escolhido (a tela inicial volta a pedir a escolha). */
export function forgetClub() {
  home = null
  snapshot = { home, current: snapshot.current }
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Sem localStorage: nada guardado.
  }
  emit()
}

export const currentClub = () => snapshot.current

/** O clube da vez e o da pessoa. */
export const useClubs = () => useSyncExternalStore(subscribe, () => snapshot)
/** O clube da vez. */
export const useClub = () => useClubs().current

/** Nas mensagens do Ginga, `{clube}` vira o nome do clube da vez. */
export const brand = (text: string, club: Club) => text.replaceAll('{clube}', club.name)
