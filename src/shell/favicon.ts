/**
 * Favicon do tema do painel: no escuro, a caixa branca com a bola escura (`public/favicon-dark.svg`, o padrão do
 * index.html); no claro, o inverso (`favicon-light.svg`). No dev local (`npm run dev`), sempre a caixa laranja
 * (`favicon-dev.svg`), para a aba local não se confundir com a do GitHub Pages. BASE_URL para funcionar no dev e no
 * GitHub Pages.
 */
export function setFavicon(dark: boolean) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    link.type = 'image/svg+xml'
    document.head.appendChild(link)
  }
  const name = import.meta.env.DEV ? 'dev' : dark ? 'dark' : 'light'
  link.href = `${import.meta.env.BASE_URL}favicon-${name}.svg`
}
