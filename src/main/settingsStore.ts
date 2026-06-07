import Store from 'electron-store'
import { safeStorage } from 'electron'
import type { AppSettings, DirectionConfig, InputSource } from '@shared/types'
import { AUTO_DETECT_CODE } from '@shared/languages'

const DEFAULT_PRIMARY_LANGUAGE = 'pt'
const DEFAULT_PARTNER_LANGUAGE = 'en'

const defaultDirection = (inputSource: InputSource = 'device'): DirectionConfig => ({
  inputSource,
  inputDeviceId: null,
  outputDeviceId: null,
  sourceLanguage: AUTO_DETECT_CODE,
  targetLanguage: DEFAULT_PARTNER_LANGUAGE
})

type StoredShape = {
  settings: AppSettings
  apiKeyEncrypted?: string
  apiKeyPlain?: string
}

const defaults: StoredShape = {
  settings: {
    hasApiKey: false,
    mode: 'continuous',
    hotkeys: {
      A: 'F1',
      B: 'F2'
    },
    primaryLanguage: DEFAULT_PRIMARY_LANGUAGE,
    directions: {
      A: {
        ...defaultDirection('device'),
        sourceLanguage: DEFAULT_PRIMARY_LANGUAGE,
        targetLanguage: DEFAULT_PARTNER_LANGUAGE
      },
      B: {
        ...defaultDirection('device'),
        sourceLanguage: AUTO_DETECT_CODE,
        targetLanguage: DEFAULT_PRIMARY_LANGUAGE
      }
    },
    theme: 'dark',
    firstRunCompleted: false
  }
}

const store = new Store<StoredShape>({
  name: 'tradutor-settings',
  defaults,
  clearInvalidConfig: true
})

export function getSettings(): AppSettings {
  const s = store.get('settings', defaults.settings)
  const primaryLanguage = s.primaryLanguage || defaults.settings.primaryLanguage
  const mergedA: DirectionConfig = {
    ...defaults.settings.directions.A,
    ...(s.directions?.A || {})
  }
  const mergedB: DirectionConfig = {
    ...defaults.settings.directions.B,
    ...(s.directions?.B || {})
  }
  return {
    ...defaults.settings,
    ...s,
    hasApiKey: hasApiKey(),
    primaryLanguage,
    hotkeys: { ...defaults.settings.hotkeys, ...(s.hotkeys || {}) },
    directions: {
      A: mergedA,
      B: mergedB
    }
  }
}

export function setSettings(partial: Partial<AppSettings>): AppSettings {
  const current = getSettings()
  const next: AppSettings = {
    ...current,
    ...partial,
    hotkeys: { ...current.hotkeys, ...(partial.hotkeys || {}) },
    directions: {
      A: { ...current.directions.A, ...(partial.directions?.A || {}) },
      B: { ...current.directions.B, ...(partial.directions?.B || {}) }
    }
  }
  const { hasApiKey: _omit, ...persistable } = next
  store.set('settings', persistable as AppSettings)
  return getSettings()
}

function readStoredApiKey(): string | null {
  const enc = store.get('apiKeyEncrypted')
  if (enc && safeStorage.isEncryptionAvailable()) {
    try {
      return safeStorage.decryptString(Buffer.from(enc as string, 'base64'))
    } catch {
      return null
    }
  }
  const plain = store.get('apiKeyPlain')
  return typeof plain === 'string' && plain.length > 0 ? plain : null
}

export function hasApiKey(): boolean {
  if (readStoredApiKey()) return true
  return Boolean(process.env.OPENAI_API_KEY)
}

export function getApiKey(): string | null {
  const stored = readStoredApiKey()
  if (stored) return stored
  return process.env.OPENAI_API_KEY ?? null
}

export function setApiKey(key: string): boolean {
  const trimmed = key.trim()
  if (!trimmed) {
    store.delete('apiKeyEncrypted')
    store.delete('apiKeyPlain')
    return false
  }
  if (safeStorage.isEncryptionAvailable()) {
    const buf = safeStorage.encryptString(trimmed)
    store.set('apiKeyEncrypted', buf.toString('base64'))
    store.delete('apiKeyPlain')
  } else {
    store.set('apiKeyPlain', trimmed)
    store.delete('apiKeyEncrypted')
  }
  return true
}
