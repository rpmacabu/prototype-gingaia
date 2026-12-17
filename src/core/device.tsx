import { createContext, useContext, type ReactNode } from 'react'

export type Platform = 'ios' | 'android'

/**
 * Um aparelho do simulador (desktop): o sistema, o tamanho da tela em pontos e as áreas da barra de status e da barra
 * de gestos. Copiado do demo-hub/app-vendas, só com os dois aparelhos que o protótipo usa.
 */
export type DeviceModel = {
  id: string
  platform: Platform
  label: string
  width: number
  height: number
  safeTop: number
  safeBottom: number
  /** O recorte da câmera no alto da tela: a barra de status deixa o espaço dele. */
  cutout: 'island' | 'hole'
}

export const DEVICE_MODELS: DeviceModel[] = [
  { id: 'iphone-18-pro', platform: 'ios', label: 'iPhone 18 Pro', width: 402, height: 874, safeTop: 62, safeBottom: 34, cutout: 'island' },
  { id: 'galaxy-s25', platform: 'android', label: 'Galaxy S25', width: 412, height: 887, safeTop: 36, safeBottom: 24, cutout: 'hole' },
]

/** Ids antigos que ainda podem estar salvos no navegador. */
const RENAMED: Record<string, string> = { 'android-20-9': 'galaxy-s25' }

/** Aparelho pelo id. Desconhecido: o primeiro (iPhone 18 Pro). */
export function deviceModel(id: string | null | undefined): DeviceModel {
  const real = (id && RENAMED[id]) ?? id
  return DEVICE_MODELS.find((d) => d.id === real) ?? DEVICE_MODELS[0]
}

/**
 * `simulated`: o app roda dentro da moldura do desktop, com a barra de status, o indicador de gestos e o teclado
 * desenhados pelo protótipo. No celular de verdade é false: quem desenha isso é o próprio sistema.
 */
type DeviceContextValue = { platform: Platform; device: DeviceModel | null; simulated: boolean }

const DeviceContext = createContext<DeviceContextValue>({ platform: 'ios', device: null, simulated: false })

export function DeviceProvider({ device, children }: { device: DeviceModel | null; children: ReactNode }) {
  const platform: Platform = device?.platform ?? (/android/i.test(navigator.userAgent) ? 'android' : 'ios')
  return <DeviceContext.Provider value={{ platform, device, simulated: !!device }}>{children}</DeviceContext.Provider>
}

export const useDevice = () => useContext(DeviceContext)
