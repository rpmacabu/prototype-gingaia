import { useEffect } from 'react'

/**
 * Clicar fora do celular (painel, fundo) não tira o foco do app (copiado do demo-hub/app-vendas, `useKeepAppFocus` em
 * `dev-panel/DevPanel.tsx`). O foco do navegador sai do campo (senão os botões do painel não funcionariam), mas o app
 * nem fica sabendo: o campo fica "estacionado" (`data-parked`, que mantém o contorno de focado), o teclado simulado
 * continua aberto e o campo ganha o foco de volta no próximo toque dentro do celular, antes do toque agir.
 */
export function useKeepAppFocus() {
  useEffect(() => {
    // Só vale para foco perdido por um clique fora do celular. Quando o próprio app tira o foco
    // (troca de tela, fechar o teclado), deixa passar.
    let outsideClick = false
    let parked: HTMLElement | null = null
    const unpark = () => {
      parked?.removeAttribute('data-parked')
      parked = null
    }
    const onPointerDown = (e: PointerEvent) => {
      const inApp = e.target instanceof Element && !!e.target.closest('.app-root')
      outsideClick = !inApp
      if (outsideClick) {
        // O blur do clique vem no mousedown, logo depois; passado o clique, a marca não vale mais.
        window.setTimeout(() => (outsideClick = false), 0)
        return
      }
      if (!parked) return
      const el = parked
      unpark()
      if (el.isConnected && !document.activeElement?.closest('input, textarea, select, [contenteditable="true"]')) {
        el.focus({ preventScroll: true })
      }
    }
    const onFocusIn = (e: FocusEvent) => {
      // O foco foi para outro campo de verdade (do app ou do painel): esquece o estacionado.
      // Foco andando entre botões e menus do painel não conta.
      if (!parked || e.target === parked || !(e.target instanceof Element)) return
      if (!e.target.closest('.app-root, input, textarea, select, [contenteditable="true"]')) return
      // O app não ficou sabendo da saída: avisa agora, para o campo fechar o teclado e perder o contorno.
      const el = parked
      unpark()
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: e.target }))
      el.dispatchEvent(new FocusEvent('blur', { relatedTarget: e.target }))
    }
    const onFocusOut = (e: FocusEvent) => {
      if (!outsideClick) return
      const from = e.target
      if (!(from instanceof HTMLElement) || !from.closest('.app-root')) return
      const to = e.relatedTarget instanceof HTMLElement ? e.relatedTarget : null
      if (to?.closest('.app-root')) return
      if (to?.closest('input, textarea, select, [contenteditable="true"]')) return
      // Foco indo para fora do celular (painel, fundo): o app nem fica sabendo (para o evento antes do React).
      e.stopImmediatePropagation()
      unpark()
      parked = from
      from.setAttribute('data-parked', '')
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('focusin', onFocusIn, true)
    document.addEventListener('focusout', onFocusOut, true)
    return () => {
      unpark()
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('focusin', onFocusIn, true)
      document.removeEventListener('focusout', onFocusOut, true)
    }
  }, [])
}
