import type { TranslationSessionSecretRequest } from './sessionConfig'

export type DirectionId = 'A' | 'B'

export type Mode = 'continuous' | 'ptt'

export type SessionStatus = 'idle' | 'connecting' | 'active' | 'error'

export type InputSource = 'device' | 'loopback'

export interface DirectionConfig {
  inputSource: InputSource
  inputDeviceId: string | null
  outputDeviceId: string | null
  sourceLanguage: string
  targetLanguage: string
  loopbackLabel?: string
}

export interface PttHotkeys {
  A: string
  B: string
}

export interface AppSettings {
  hasApiKey: boolean
  mode: Mode
  hotkeys: PttHotkeys
  primaryLanguage: string
  directions: {
    A: DirectionConfig
    B: DirectionConfig
  }
  theme: 'dark' | 'light'
  firstRunCompleted: boolean
}

export interface ClientSecretResponse {
  client_secret: string
  expires_at?: number
  [key: string]: unknown
}

export type LoopbackSourceKind = 'window' | 'screen'

export interface LoopbackSource {
  id: string
  name: string
  kind: LoopbackSourceKind
  thumbnailDataUrl: string
  appIconDataUrl?: string
  isOwnWindow: boolean
}

export type LoopbackSuppressionReason = 'not-supported' | 'native-app' | 'unknown'

export interface LoopbackSuppression {
  active: boolean
  reason?: LoopbackSuppressionReason
  displaySurface?: string
}

export type RealtimeEvent =
  | { type: 'session.input_transcript.delta'; delta: string }
  | { type: 'session.output_transcript.delta'; delta: string }
  | { type: 'session.input_transcript.completed'; transcript?: string }
  | { type: 'session.output_transcript.completed'; transcript?: string }
  | { type: 'error'; error?: { message?: string; code?: string } }
  | { type: string; [k: string]: unknown }

export interface PttEventPayload {
  direction: DirectionId
  pressed: boolean
}

export type SystemPanelTarget = 'volume-mixer' | 'sound-control-panel'

export interface IpcApi {
  createClientSecret: (config: TranslationSessionSecretRequest) => Promise<ClientSecretResponse>
  getSettings: () => Promise<AppSettings>
  setSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>
  hasApiKey: () => Promise<boolean>
  setApiKey: (key: string) => Promise<boolean>
  registerPttHotkey: (direction: DirectionId, accelerator: string) => Promise<{ ok: boolean; error?: string }>
  unregisterPttHotkeys: () => Promise<void>
  onPttEvent: (handler: (payload: PttEventPayload) => void) => () => void
  openExternal: (url: string) => Promise<void>
  openSystemPanel: (target: SystemPanelTarget) => Promise<{ ok: boolean; error?: string }>
  listLoopbackSources: () => Promise<LoopbackSource[]>
  selectLoopbackSource: (id: string) => Promise<void>
  clearLoopbackSource: () => Promise<void>
}

declare global {
  interface Window {
    api: IpcApi
  }
}
