import { createContext, useContext } from 'react'

/**
 * Onde o app abre o que flutua (bottom sheet): no desktop, dentro da tela do aparelho, não no <body> da página.
 * Sem isso, o portal jogaria o bottom sheet para fora do celular. No celular de verdade é null (o <body>).
 */
export const AppPortalContext = createContext<HTMLElement | null>(null)

export const useAppPortal = () => useContext(AppPortalContext)
