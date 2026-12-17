import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useDevice } from '@/core/device'
import { cn } from '@/lib/utils'
import gbBackspace from './gboard/backspace.svg'
import gbBackspaceNum from './gboard/backspace-num.svg'
import gbChevron from './gboard/chevron.svg'
import gbCollapse from './gboard/collapse.svg'
import gbEmoji from './gboard/emoji.svg'
import gbGif from './gboard/gif.svg'
import gbKeyboard from './gboard/keyboard.svg'
import gbLanguage from './gboard/language.svg'
import gbMic from './gboard/mic.svg'
import gbMore from './gboard/more.svg'
import gbReturn from './gboard/return.svg'
import gbSend from './gboard/send.svg'
import gbSettings from './gboard/settings.svg'
import gbShift from './gboard/shift.svg'
import gbSpace from './gboard/space.svg'
import gbSticker from './gboard/sticker.svg'
import gbTranslate from './gboard/translate.svg'

/**
 * Teclado simulado, desenhado pelo app dentro da moldura. O numérico digita no campo focado;
 * o teclado físico do computador também funciona. A tela lê a altura em `--kb` para subir o conteúdo.
 * Cada tecla tem `data-key` (o caractere, "back" ou "suggestion"): é onde o Play do Dev Panel toca para digitar.
 */

/**
 * number: CPF e código. phone: celular (no iOS ganha a tecla "+*#").
 * text: campo de texto. O teclado de letras é só ilustração: as teclas não digitam (digita-se pelo teclado do computador).
 */
export type KeyboardVariant = 'number' | 'phone' | 'text'

/**
 * Código que o sistema oferece em cima do teclado. iOS: barra com a origem ("Das Mensagens" no SMS,
 * "Do WhatsApp" no iOS 26+); Android: sugestão do Gboard/preenchimento automático (só SMS).
 */
export type KeyboardSuggestion = { code: string; onPick: () => void; source?: string }

type KeyHandler = {
  onDigit: (d: string) => void
  onBackspace: () => void
  variant?: KeyboardVariant
  suggestion?: KeyboardSuggestion
}

type KeyboardCtx = {
  focus: (h: KeyHandler) => void
  blur: (h: KeyHandler) => void
  height: number
}

const Ctx = createContext<KeyboardCtx>({ focus: () => {}, blur: () => {}, height: 0 })

/** Android: 338 em todas as versões (componente Keyboard do Material 3 Design Kit, retrato). */
export const KEYBOARD_HEIGHT = { ios: 318, android: 338 }
/** Teclado de letras: iOS 352 (componente `ios-keyboard` Type=Default da App UI); Android 338 (Material 3). */
const TEXT_KEYBOARD_HEIGHT = { ios: 352, android: 338 }
/**
 * Barra de navegação entre campos do iOS (↑ ↓ e ✓), flutuando em cima do teclado: cápsula de 48 + 6 de respiro até o
 * teclado (kit iOS 27 da Apple, `Accessory Bar - iPhone/Web Form` e o exemplo `Type=Find`; decidido 17/11/2026).
 */
const ACCESSORY_HEIGHT = 54

/** Campos da tela aberta (para pular de um para o outro), em ordem. */
function screenFields(): HTMLElement[] {
  const active = document.activeElement
  const scope = (active instanceof HTMLElement && active.closest('[data-screen]')) || document.querySelector('.app-root')
  if (!scope) return []
  return [...scope.querySelectorAll<HTMLElement>('input, textarea')].filter(
    (el) => !(el as HTMLInputElement).disabled && el.offsetParent !== null,
  )
}

/** Posição do campo focado entre os campos da tela: quantos são e qual é o atual. */
type FieldNav = { count: number; index: number }
const readNav = (): FieldNav => {
  const fields = screenFields()
  return { count: fields.length, index: fields.indexOf(document.activeElement as HTMLElement) }
}
/** Formulário (com envio) do campo focado, se houver. */
const formOfFocused = () => (document.activeElement instanceof HTMLElement ? document.activeElement.closest('form') : null)

/** Vai para o campo anterior (-1) ou seguinte (+1). */
const moveField = (delta: number) => {
  const fields = screenFields()
  const i = fields.indexOf(document.activeElement as HTMLElement)
  fields[i + delta]?.focus()
}
/** "OK"/concluir: fecha o teclado. */
const closeKeyboard = () => (document.activeElement as HTMLElement | null)?.blur()
/**
 * Barra de sugestão em cima do teclado (só aparece com código de SMS). No Android ela ocupa o lugar
 * da barra de ferramentas do teclado, então não soma altura.
 */
const SUGGESTION_HEIGHT = { ios: 44, android: 0 }

/**
 * `paused`: a tela ainda está entrando (transição de página). O campo pode já estar focado, mas o teclado
 * simulado só sobe quando a tela para, como no aparelho; senão ele aparece antes e a tela passa por baixo.
 */
export function KeyboardProvider({ children, paused = false, screen }: { children: ReactNode; paused?: boolean; screen?: string }) {
  const { platform } = useDevice()
  const [active, setActive] = useState<KeyHandler | null>(null)

  // Trocou de tela: a que sai continua montada até a animação acabar, com o campo focado. Sem isto, o teclado
  // voltava a subir por cima da tela nova. Fica só se o foco já está num campo da tela nova (ela focou antes daqui).
  useEffect(() => {
    if (!screen) return
    const el = document.activeElement
    const inScreen = el instanceof HTMLElement && el.closest('[data-screen]')?.getAttribute('data-screen') === screen
    if (inScreen) return
    if (el instanceof HTMLElement) el.blur()
    setActive(null)
  }, [screen])
  const blurTimer = useRef<number | undefined>(undefined)

  const focus = useCallback((h: KeyHandler) => {
    window.clearTimeout(blurTimer.current)
    setActive(() => h)
  }, [])
  const blur = useCallback((h: KeyHandler) => {
    blurTimer.current = window.setTimeout(() => setActive((cur) => (cur === h ? null : cur)), 60)
  }, [])

  const shown = paused ? null : active
  // Navegação entre campos (só quando a tela tem mais de um): relida a cada campo focado.
  const [nav, setNav] = useState<FieldNav>({ count: 0, index: -1 })
  useEffect(() => {
    if (!shown) return
    const t = window.setTimeout(() => setNav(readNav()), 0)
    return () => window.clearTimeout(t)
  }, [shown])
  const multiField = nav.count > 1
  const accessory = platform === 'ios' && multiField
  const base = shown?.variant === 'text' ? TEXT_KEYBOARD_HEIGHT[platform] : KEYBOARD_HEIGHT[platform]
  const height = shown ? base + (shown.suggestion ? SUGGESTION_HEIGHT[platform] : 0) + (accessory ? ACCESSORY_HEIGHT : 0) : 0

  // Campo focado sempre visível, como no Flutter: quando o teclado abre (ou o foco muda de campo), a área
  // rolável da tela rola até o campo inteiro (rótulo + caixa) ficar entre o topo e o botão de baixo.
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let timer: number | undefined
    // Não espera o teclado subir: a conta já usa a altura final dele, e a rolagem corre junto com ele.
    // (Só um instante para o React aplicar a altura nova em --kb.)
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => revealFocused(root), 20)
    }
    if (height > 0) schedule()
    root.addEventListener('focusin', schedule)
    return () => {
      window.clearTimeout(timer)
      root.removeEventListener('focusin', schedule)
    }
  }, [height])

  return (
    <Ctx.Provider value={{ focus, blur, height }}>
      <div ref={rootRef} className="absolute inset-0" style={{ ['--kb' as string]: `${height}px` }}>
        {children}
        <AnimatePresence>{shown && <FakeKeyboard key="kb" handler={shown} nav={multiField ? nav : null} />}</AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export const useKeyboard = () => useContext(Ctx)

const noop = () => {}

/**
 * Liga um campo de texto ao teclado de letras simulado.
 * Foco abre, blur fecha; sair da tela com o campo focado também fecha.
 */
export function useTextKeyboard() {
  const kb = useKeyboard()
  const handler = useMemo<KeyHandler>(() => ({ onDigit: noop, onBackspace: noop, variant: 'text' }), [])
  const { blur } = kb
  useEffect(() => () => blur(handler), [blur, handler])
  return {
    /** Espalhe no campo: `<input {...keys.props} />`. */
    props: {
      onFocus: () => kb.focus(handler),
      onBlur: (e: { currentTarget: Element }) => {
        // Janela/aba perdeu o foco (o campo continua o focado da página): não fecha o teclado.
        if (document.activeElement === e.currentTarget) return
        kb.blur(handler)
      },
    },
    /** Fecha o teclado quando o campo some da tela ainda focado (o navegador nem sempre avisa). */
    release: () => kb.blur(handler),
  }
}

/** Folga entre o campo e a borda da área visível. */
const REVEAL_MARGIN = 16

/** Quanto tempo a rolagem acompanha o teclado (ele leva 0,3 s; a tela encolhe em 0,2 s). */
const REVEAL_FOLLOW_MS = 450
/** Fração do caminho que anda a cada quadro: chega suave, sem um "pulo". */
const REVEAL_EASE = 0.3
let revealRun = 0

/**
 * Leva o campo focado para a área visível, quadro a quadro, enquanto o teclado sobe e a tela encolhe.
 * Uma rolagem só, calculada no começo, não serve: no começo a tela ainda não encolheu e o navegador
 * não deixa rolar até onde precisa. Acompanhando, o campo chega junto com o teclado (como no Flutter).
 */
function revealFocused(root: HTMLElement) {
  const run = ++revealRun
  const start = performance.now()
  const step = () => {
    if (run !== revealRun) return
    const delta = focusedDelta(root)
    if (delta !== null && Math.abs(delta.px) > 0.5) {
      const { scroller, px } = delta
      scroller.scrollTop += Math.abs(px) < 2 ? px : px * REVEAL_EASE
    }
    if (performance.now() - start < REVEAL_FOLLOW_MS || (delta !== null && Math.abs(delta.px) > 1)) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

/** Quanto falta rolar (em px do app) para o campo focado ficar inteiro entre o topo e o rodapé. */
function focusedDelta(root: HTMLElement): { scroller: HTMLElement; px: number } | null {
  const el = document.activeElement
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) || !root.contains(el)) return null
  const target = el.closest<HTMLElement>('[data-field]') ?? el
  let scroller = target.parentElement
  while (scroller && scroller !== root) {
    const { overflowY } = getComputedStyle(scroller)
    if (overflowY === 'auto' || overflowY === 'scroll') break
    scroller = scroller.parentElement
  }
  if (!scroller || scroller === root) return null
  const s = scroller.getBoundingClientRect()
  const t = target.getBoundingClientRect()
  // A moldura do desktop é escalada: converte a diferença da tela para pixels do app.
  const k = s.height / scroller.offsetHeight || 1
  // Rodapé que flutua por cima (botão com degradê): o espaço dele embaixo não conta como visível.
  const covered = parseFloat(getComputedStyle(scroller).paddingBottom) || 0
  // Tela que não encolhe com o teclado (resizeToAvoidBottomInset={false}): o que fica atrás dele também não conta.
  const kbTop = root.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(root).getPropertyValue('--kb')) || 0) * k
  const bottom = Math.min(s.bottom - covered * k, kbTop)
  let px = 0
  if (t.bottom > bottom - REVEAL_MARGIN * k) px = (t.bottom - bottom) / k + REVEAL_MARGIN
  else if (t.top < s.top + REVEAL_MARGIN * k) px = (t.top - s.top) / k - REVEAL_MARGIN
  // Não dá para rolar além do fim (nem antes do começo): o que sobra não é "falta".
  const max = scroller.scrollHeight - scroller.clientHeight
  px = Math.max(-scroller.scrollTop, Math.min(px, max - scroller.scrollTop))
  return { scroller, px }
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const
/** Letras embaixo dos números, como no teclado numérico do iPhone (gravação do app real). */
const LETTERS: Record<string, string> = { '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL', '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ' }

/**
 * `nav`: a tela tem mais de um campo. iOS ganha a cápsula ↑ ↓ / ✓ flutuando em cima do teclado; Android usa a tecla de ação
 * (→ avança, ✓ conclui no último campo), como o Gboard com TextInputAction.next/done.
 */
function FakeKeyboard({ handler, nav }: { handler: KeyHandler; nav: FieldNav | null }) {
  const { platform } = useDevice()
  const ios = platform === 'ios'
  const last = !!nav && nav.index >= nav.count - 1
  const press = (k: string) => (k === 'back' ? handler.onBackspace() : handler.onDigit(k))

  const suggestion = handler.suggestion
  return (
    <motion.div
      data-spacing="skip"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      // 0,3 s: perto dos 0,25 s do teclado do iPhone (a mola antiga levava uns 0,43 s).
      transition={{ type: 'tween', duration: 0.3, ease: [0.35, 0.91, 0.33, 0.97] }}
      // iOS: a barra de navegação flutua solta em cima; o vidro e o fundo ficam só no teclado (div de dentro).
      className="absolute inset-x-0 bottom-0 z-40 flex flex-col"
      style={{
        background: ios ? undefined : 'var(--android-keyboard-bg)',
        fontFamily: ios ? 'var(--font-ios)' : 'var(--font-android)',
      }}
      // Clicar no teclado não pode tirar o foco do campo.
      onPointerDown={(e) => e.preventDefault()}
    >
      {!ios ? (
        <Gboard handler={handler} action={nav ? (last ? 'done' : 'next') : null} />
      ) : (
      <>
      {nav && <AccessoryBar nav={nav} />}
      <div className="ios-glass flex flex-col" style={{ background: 'var(--ios-keyboard-bg)', borderRadius: '27px 27px 0 0' }}>
      {suggestion && <SuggestionBar ios={ios} suggestion={suggestion} />}
      {handler.variant === 'text' ? (
        <AlphaKeys ios={ios} height={TEXT_KEYBOARD_HEIGHT[platform]} action={nav ? (last ? 'done' : 'next') : null} />
      ) : (
      <div
        className="grid grid-cols-3 gap-1.5"
        style={{
          // Com a barra de sugestão, o iOS encolhe o respiro de cima do teclado (a barra ocupa esse espaço).
          height: KEYBOARD_HEIGHT[platform] - (suggestion && ios ? 16 : 0),
          padding: ios ? `${suggestion ? 8 : 24}px 7.67px 76px` : '12px 8px 52px',
        }}
      >
        {KEYS.map((k, i) =>
          k === '' ? (
            ios && handler.variant === 'phone' ? (
              <div key={i} className="flex items-center justify-center text-[19px] tracking-[2px]" style={{ color: 'var(--ios-label)' }}>
                +*#
              </div>
            ) : (
              <div key={i} />
            )
          ) : (
            <button
              key={i}
              type="button"
              data-key={k}
              onClick={() => press(k)}
              className="flex items-center justify-center rounded-[8.5px] text-[23px] leading-[28px] active:brightness-90"
              style={{
                background: k === 'back' ? 'transparent' : ios ? 'var(--ios-keyboard-key)' : 'var(--android-keyboard-key)',
                color: k === 'back' ? 'var(--ios-keyboard-glyph)' : 'var(--ios-label)',
                // iOS 26 tirou a sombra de baixo das teclas; o Android segue com ela.
                boxShadow: k === 'back' || ios ? 'none' : '0 1px 0 rgba(0,0,0,0.12)',
              }}
            >
              {k === 'back' ? (
                <svg width="24" height="18" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                  <path d="M7 1h15a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7L1 9z" />
                  <path d="M11 6l6 6M17 6l-6 6" strokeLinecap="round" />
                </svg>
              ) : ios ? (
                <span className="flex flex-col items-center leading-none">
                  <span className="text-[25px] leading-[26px]">{k}</span>
                  <span className="h-[11px] text-[10px] leading-[11px] font-semibold tracking-[2px]">{LETTERS[k] ?? ''}</span>
                </span>
              ) : (
                k
              )}
            </button>
          ),
        )}
      </div>
      )}
      </div>
      </>
      )}
    </motion.div>
  )
}

/** Sugestão do código em cima do teclado. Tocar preenche o campo inteiro. */
function SuggestionBar({ ios, suggestion }: { ios: boolean; suggestion: KeyboardSuggestion }) {
  if (ios) {
    return (
      <button
        type="button"
        data-key="suggestion"
        onClick={suggestion.onPick}
        className="flex flex-col items-center justify-center pt-3 active:opacity-60"
        style={{ height: SUGGESTION_HEIGHT.ios + 16 }}
      >
        <span className="text-[13px] leading-4" style={{ color: 'var(--ios-keyboard-muted)' }}>
          {suggestion.source ?? 'Das Mensagens'}
        </span>
        <span className="text-[17px] leading-[22px] font-semibold" style={{ color: 'var(--ios-label)' }}>
          {suggestion.code}
        </span>
      </button>
    )
  }
  return (
    <div className="flex h-[44px] shrink-0 items-center justify-center">
      <button
        type="button"
        data-key="suggestion"
        onClick={suggestion.onPick}
        className="flex h-8 items-center gap-2 rounded-full px-3 text-[14px] font-medium active:opacity-70"
        style={{ background: 'var(--android-keyboard-chip)', color: 'var(--android-keyboard-chip-text)' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2z" opacity=".9" />
        </svg>
        {suggestion.code}
      </button>
    </div>
  )
}

const ALPHA_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

/** Barra do iOS para pular entre campos (‹ ›) e fechar o teclado (OK). Fica em cima do teclado. */
function AccessoryBar({ nav }: { nav: FieldNav }) {
  const canPrev = nav.index > 0
  const canNext = nav.index >= 0 && nav.index < nav.count - 1
  const tone = (enabled: boolean) => ({ color: 'var(--ios-label)', opacity: enabled ? 1 : 0.25 })
  return (
    // Kit iOS 27 (Web Form): uma cápsula de vidro de 48, a 11 das bordas, 6 acima do teclado. Setas à esquerda (18 da
    // borda da cápsula, 32 entre elas) e o check que fecha o teclado à direita, tudo na cor do texto (preto).
    <div className="flex shrink-0 px-[11px] pb-[6px]" style={{ height: ACCESSORY_HEIGHT }}>
      <div
        className="flex h-12 flex-1 items-center justify-between rounded-full px-[7px] backdrop-blur-xl"
        style={{ background: 'var(--ios-accessory-glass)', boxShadow: 'var(--ios-accessory-shadow)' }}
      >
        <div className="flex items-center gap-[10px]">
          <button type="button" aria-label="Campo anterior" disabled={!canPrev} onClick={() => moveField(-1)} className="flex size-[44px] items-center justify-center" style={tone(canPrev)}>
            <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 10l8-8 8 8" />
            </svg>
          </button>
          <button type="button" aria-label="Próximo campo" disabled={!canNext} onClick={() => moveField(1)} className="flex size-[44px] items-center justify-center" style={tone(canNext)}>
            <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 2l8 8 8-8" />
            </svg>
          </button>
        </div>
        <button type="button" aria-label="Concluir" onClick={closeKeyboard} className="flex size-[44px] items-center justify-center" style={{ color: 'var(--ios-label)' }}>
          <svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 8.5l5.5 5.5L18 2" />
          </svg>
        </button>
      </div>
    </div>
  )
}

/**
 * Teclado de letras, só ilustração: as letras não digitam (digita-se pelo teclado do computador).
 * iOS fiel ao componente `ios-keyboard` Type=Default da App UI (iOS 26): sugestões, teclas brancas de 45
 * com raio 8,5, "ABC", espaço, retorno azul, emoji e microfone. A faixa das sugestões fica vazia. O do Android fica em `Gboard`.
 * `action`: com mais de um campo na tela, a tecla de retorno/ação avança ou conclui.
 */
function AlphaKeys({ height, action }: { ios: boolean; height: number; action: 'next' | 'done' | null }) {
  const key = 'flex h-[45px] items-center justify-center rounded-[8.5px] select-none'
  const keyStyle = { background: 'var(--ios-keyboard-key)', color: 'var(--ios-keyboard-glyph)' }
  const glyph = 'text-[25px] leading-[30px] -translate-y-[2.5px]'
  return (
    <div aria-hidden={!action} className="flex flex-col items-center" style={{ height, padding: '12px 0 0' }}>
      {/* Faixa das sugestões de autocorreção, vazia (decidido 07/11/2026; antes mostrava "Olá"): mantém a altura do teclado. */}
      <div className="h-[25px] w-full" />
      <div className="flex w-full flex-col gap-[11px] px-[8.5px] pt-[12px]">
        {ALPHA_ROWS.slice(0, 2).map((row, r) => (
          <div key={row} className="flex gap-[6px]" style={{ padding: r === 1 ? '0 20px' : 0 }}>
            {row.split('').map((c) => (
              <span key={c} data-key={c} className={cn(key, 'min-w-0 flex-1')} style={keyStyle}>
                <span className={glyph}>{c}</span>
              </span>
            ))}
          </div>
        ))}
        <div className="flex items-center gap-[14.25px]">
          <span className={cn(key, 'w-[44.67px] shrink-0')} style={keyStyle}>
            <svg width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
              <path d="M11 2 2 11h4.8v7h8.4v-7H20z" />
            </svg>
          </span>
          <div className="flex flex-1 gap-[6px]">
            {ALPHA_ROWS[2].split('').map((c) => (
              <span key={c} data-key={c} className={cn(key, 'min-w-0 flex-1')} style={keyStyle}>
                <span className={glyph}>{c}</span>
              </span>
            ))}
          </div>
          <span className={cn(key, 'w-[45px] shrink-0')} style={keyStyle}>
            <svg width="24" height="18" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <path d="M7 1h15a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7L1 9z" />
              <path d="M11 6l6 6M17 6l-6 6" strokeLinecap="round" />
            </svg>
          </span>
        </div>
        <div className="flex gap-[6px]">
          <span className={cn(key, 'w-[91.67px] shrink-0 text-[18px]')} style={keyStyle}>
            123
          </span>
          <span data-key=" " className={cn(key, 'flex-1')} style={keyStyle} />
          {/*
            Tecla de retorno com ícone, como no kit iOS 27 (decidido 17/11/2026; antes "seguinte" e "OK" em azul):
            - ↵ branca (Return - Default): vai para o próximo campo; no último campo de uma tela sem envio, fecha o teclado.
            - → azul (Return - Prominent): só no último campo de um formulário com envio; tocar envia o formulário.
            [PREENCHER: confirmar no aparelho quando o iOS 26/27 pinta a tecla de azul]
          */}
          {(() => {
            const submits = action !== 'next' && !!formOfFocused()
            const label = action === 'next' ? 'Próximo campo' : submits ? 'Enviar' : 'Concluir'
            const glyph = submits ? (
              <svg width="22" height="18" viewBox="0 0 22 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 9h17M12 2l7 7-7 7" />
              </svg>
            ) : (
              <svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 2v6a2 2 0 0 1-2 2H3" />
                <path d="M7 6l-4 4 4 4" />
              </svg>
            )
            const style = submits ? { background: 'var(--ios-tint)', color: 'var(--ios-label-inverse)' } : keyStyle
            if (!action) return <span className={cn(key, 'w-[92px] shrink-0')} style={style}>{glyph}</span>
            return (
              <button
                type="button"
                aria-label={label}
                onClick={() => {
                  if (action === 'next') return moveField(1)
                  const form = formOfFocused()
                  closeKeyboard()
                  form?.requestSubmit()
                }}
                className={cn(key, 'w-[92px] shrink-0')}
                style={style}
              >
                {glyph}
              </button>
            )
          })()}
        </div>
      </div>
      {/* Emoji e microfone, embaixo (fora das teclas). */}
      <div className="flex h-[70px] w-full items-start justify-between pt-[27px] pr-[39px] pl-[36px]" style={{ color: 'var(--ios-keyboard-glyph)' }}>
        <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 14.5s1.5 2 4 2 4-2 4-2" strokeLinecap="round" />
          <circle cx="9" cy="9.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="9.5" r="1" fill="currentColor" stroke="none" />
        </svg>
        <svg width="19" height="28" viewBox="0 0 19 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <rect x="5.5" y="1" width="8" height="16" rx="4" />
          <path d="M1.5 13a8 8 0 0 0 16 0M9.5 21v6" />
        </svg>
      </div>
    </div>
  )
}


/*
 * Teclado do Android: componente `Keyboard` do Material 3 Design Kit (Figma 1NEB5UnamSqPUn8cBcis7v, 52515:32926),
 * retrato, 412 x 338. Barra de ferramentas (44) em cima, teclas (4 linhas de 46, 12 entre elas) e a faixa de
 * baixo com recolher e trocar teclado (36). A barrinha de gestos é a da moldura.
 * Versões: letras = "Base keyboard"; número (CPF, código, valor) = "Numeric only"; celular = "Keypad".
 * Ícones exportados do kit em system/gboard/.
 */

type GboardAction = 'next' | 'done' | null

function Gboard({ handler, action }: { handler: KeyHandler; action: GboardAction }) {
  const variant = handler.variant ?? 'number'
  return (
    <div className="flex flex-col" style={{ height: KEYBOARD_HEIGHT.android }}>
      {handler.suggestion ? <SuggestionBar ios={false} suggestion={handler.suggestion} /> : <GboardToolbar />}
      <div className="px-2 pt-2" aria-hidden={variant === 'text' && !action}>
        {variant === 'text' ? (
          <GboardLetters action={action} />
        ) : variant === 'phone' ? (
          <GboardKeypad handler={handler} action={action} />
        ) : (
          <GboardNumeric handler={handler} action={action} />
        )}
      </div>
      {/* Faixa de baixo: recolher (fecha o teclado) e trocar teclado. */}
      <div className="mt-auto flex h-9 shrink-0 items-start justify-between px-5">
        <button type="button" aria-label="Fechar teclado" onClick={closeKeyboard} className="-m-2 p-2">
          <img src={gbCollapse} alt="" width={20} height={20} />
        </button>
        <img src={gbKeyboard} alt="" width={20} height={20} />
      </div>
    </div>
  )
}

/** Barra de cima do Gboard (ilustração): ‹, GIF, ajustes, tradutor, figurinhas | mais, microfone. */
function GboardToolbar() {
  const icon = (src: string) => <img src={src} alt="" width={24} height={24} className="shrink-0" />
  return (
    <div aria-hidden className="flex h-[44px] shrink-0 items-center gap-6 p-2">
      <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full" style={{ background: 'var(--android-keyboard-back-chip)' }}>
        <img src={gbChevron} alt="" width={24} height={24} className="rotate-180" />
      </span>
      <div className="flex min-w-0 flex-1 items-center">
        <div className="flex flex-1 items-center justify-between pr-8">
          {icon(gbGif)}
          {icon(gbSettings)}
          {icon(gbTranslate)}
          {icon(gbSticker)}
        </div>
        <span className="h-6 w-px shrink-0" style={{ background: 'var(--android-keyboard-divider)' }} />
        <div className="flex items-center gap-[30px] pl-5">
          {icon(gbMore)}
          {icon(gbMic)}
        </div>
      </div>
    </div>
  )
}

const gbKey = 'flex h-[46px] items-center justify-center select-none'
const gbLetter = { background: 'var(--android-keyboard-key)', color: 'var(--android-keyboard-label)' }
const gbSpecial = { background: 'var(--android-keyboard-special)', color: 'var(--android-keyboard-muted)' }

/** Tecla de ação (inverse-primary): sem navegação mostra o ícone do kit; com, → avança e ✓ conclui. */
function GboardActionKey({ action, idle, className }: { action: GboardAction; idle: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={action === 'next' ? 'Próximo campo' : 'Concluir'}
      onClick={() => (action === 'next' ? moveField(1) : closeKeyboard())}
      className={cn(gbKey, 'rounded-full active:brightness-95', className)}
      style={{ background: 'var(--android-keyboard-action)', color: 'var(--android-keyboard-action-text)' }}
    >
      {action === 'next' ? (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
        </svg>
      ) : action === 'done' ? (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
        </svg>
      ) : (
        <img src={idle} alt="" className="size-6" />
      )}
    </button>
  )
}

/** Base keyboard: teclas de raio 6, 6 entre elas; shift e apagar com 55; ?123 e enter em pílula. */
function GboardLetters({ action }: { action: GboardAction }) {
  const letter = cn(gbKey, 'min-w-0 flex-1 rounded-[6px] text-[21px] leading-6')
  return (
    <div className="flex flex-col gap-3">
      {ALPHA_ROWS.slice(0, 2).map((row, r) => (
        <div key={row} className="flex gap-[6px]" style={{ padding: r === 1 ? '0 21px' : 0 }}>
          {row.split('').map((c) => (
            <span key={c} data-key={c} className={letter} style={gbLetter}>
              {c}
            </span>
          ))}
        </div>
      ))}
      <div className="flex gap-[6px]">
        <span className={cn(gbKey, 'w-[55px] shrink-0 rounded-[6px]')} style={gbSpecial}>
          <img src={gbShift} alt="" className="size-6" />
        </span>
        {ALPHA_ROWS[2].split('').map((c) => (
          <span key={c} data-key={c} className={letter} style={gbLetter}>
            {c}
          </span>
        ))}
        <span className={cn(gbKey, 'w-[55px] shrink-0 rounded-[6px]')} style={gbSpecial}>
          <img src={gbBackspace} alt="" className="size-6" />
        </span>
      </div>
      <div className="flex gap-[6px]">
        <span
          className={cn(gbKey, 'w-[55px] shrink-0 rounded-full text-[14px] leading-5 font-medium')}
          style={{ background: 'var(--android-keyboard-mode)', color: 'var(--android-keyboard-mode-text)' }}
        >
          ?123
        </span>
        <span className={cn(gbKey, 'w-[34px] shrink-0 flex-col rounded-[6px]')} style={gbSpecial}>
          <img src={gbEmoji} alt="" className="size-3" />
          <span className="-mt-1 text-[21px] leading-[18px]">,</span>
        </span>
        <span className={cn(gbKey, 'w-[34px] shrink-0 rounded-[6px]')} style={gbLetter}>
          <img src={gbLanguage} alt="" className="size-6" />
        </span>
        <span data-key=" " className={cn(gbKey, 'min-w-0 flex-1 rounded-[6px]')} style={gbLetter} />
        <span className={cn(gbKey, 'w-[34px] shrink-0 rounded-[6px] text-[21px]')} style={gbSpecial}>
          .
        </span>
        <GboardActionKey action={action} idle={gbReturn} className="w-[55px] shrink-0" />
      </div>
    </div>
  )
}

/** Numeric only: 4 colunas de pílulas (8 entre elas). Só os números, apagar e a ação funcionam. */
function GboardNumeric({ handler, action }: { handler: KeyHandler; action: GboardAction }) {
  const digit = (d: string) => (
    <button key={d} type="button" data-key={d} onClick={() => handler.onDigit(d)} className={cn(gbKey, 'rounded-full text-[21px] leading-6 active:brightness-95')} style={gbLetter}>
      {d}
    </button>
  )
  const mark = (c: string) => (
    <span className={cn(gbKey, 'rounded-full text-[21px] leading-6')} style={gbLetter}>
      {c}
    </span>
  )
  return (
    <div className="grid grid-cols-4 gap-x-2 gap-y-3">
      {digit('1')}
      {digit('2')}
      {digit('3')}
      <span className={cn(gbKey, 'rounded-full text-[36px] leading-6')} style={gbSpecial}>
        -
      </span>
      {digit('4')}
      {digit('5')}
      {digit('6')}
      <span className={cn(gbKey, 'rounded-full')} style={gbSpecial}>
        <img src={gbSpace} alt="" className="size-8" />
      </span>
      {digit('7')}
      {digit('8')}
      {digit('9')}
      <GboardDelete onPress={handler.onBackspace} />
      {mark(',')}
      {digit('0')}
      {mark('.')}
      <GboardActionKey action={action} idle={gbSend} />
    </div>
  )
}

/** Keypad (celular): 3 colunas de 304 no meio, letras ao lado dos números; apagar, 0 e ação embaixo. */
function GboardKeypad({ handler, action }: { handler: KeyHandler; action: GboardAction }) {
  return (
    <div className="mx-auto grid w-[304px] grid-cols-3 gap-x-2 gap-y-3">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} type="button" data-key={d} onClick={() => handler.onDigit(d)} className={cn(gbKey, 'rounded-full pl-3 active:brightness-95')} style={gbLetter}>
          <span className="flex w-[50px] items-center gap-2">
            <span className="text-[21px] leading-6">{d}</span>
            <span className="text-[11px] leading-4" style={{ color: 'var(--android-keyboard-hint)' }}>
              {LETTERS[d] ?? ''}
            </span>
          </span>
        </button>
      ))}
      <GboardDelete onPress={handler.onBackspace} />
      <button type="button" data-key="0" onClick={() => handler.onDigit('0')} className={cn(gbKey, 'rounded-full text-[21px] leading-6 active:brightness-95')} style={gbLetter}>
        0
      </button>
      <GboardActionKey action={action} idle={gbSend} />
    </div>
  )
}

/** Apagar do numérico e do keypad: pílula tertiary-container. */
function GboardDelete({ onPress }: { onPress: () => void }) {
  return (
    <button type="button" aria-label="Apagar" data-key="back" onClick={onPress} className={cn(gbKey, 'rounded-full active:brightness-95')} style={{ background: 'var(--android-keyboard-delete)' }}>
      <img src={gbBackspaceNum} alt="" className="size-[26px]" />
    </button>
  )
}
