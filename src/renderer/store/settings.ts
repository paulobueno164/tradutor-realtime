import { create } from 'zustand'
import type { AppSettings, DirectionConfig, DirectionId, Mode, PttHotkeys } from '@shared/types'
import { AUTO_DETECT_CODE } from '@shared/languages'

interface SettingsState {
  loaded: boolean
  settings: AppSettings | null
  load: () => Promise<void>
  refreshHasApiKey: () => Promise<void>
  saveApiKey: (key: string) => Promise<void>
  setMode: (mode: Mode) => Promise<void>
  setHotkeys: (hotkeys: PttHotkeys) => Promise<void>
  setTheme: (theme: 'dark' | 'light') => Promise<void>
  setFirstRunCompleted: (done: boolean) => Promise<void>
  setPrimaryLanguage: (lang: string) => Promise<void>
  setPartnerLanguage: (lang: string) => Promise<void>
  updateDirection: (id: DirectionId, partial: Partial<DirectionConfig>) => Promise<void>
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  loaded: false,
  settings: null,

  async load() {
    const s = await window.api.getSettings()
    set({ settings: s, loaded: true })
    applyTheme(s.theme)
  },

  async refreshHasApiKey() {
    const has = await window.api.hasApiKey()
    const cur = get().settings
    if (cur) set({ settings: { ...cur, hasApiKey: has } })
  },

  async saveApiKey(key: string) {
    await window.api.setApiKey(key)
    await get().refreshHasApiKey()
  },

  async setMode(mode: Mode) {
    const s = await window.api.setSettings({ mode })
    set({ settings: s })
  },

  async setHotkeys(hotkeys: PttHotkeys) {
    const s = await window.api.setSettings({ hotkeys })
    set({ settings: s })
  },

  async setTheme(theme: 'dark' | 'light') {
    const s = await window.api.setSettings({ theme })
    set({ settings: s })
    applyTheme(theme)
  },

  async setFirstRunCompleted(done: boolean) {
    const s = await window.api.setSettings({ firstRunCompleted: done })
    set({ settings: s })
  },

  async setPrimaryLanguage(lang: string) {
    const cur = get().settings
    if (!cur) return
    const directions = {
      ...cur.directions,
      A: { ...cur.directions.A, sourceLanguage: lang },
      B: {
        ...cur.directions.B,
        sourceLanguage: AUTO_DETECT_CODE,
        targetLanguage: lang
      }
    }
    const s = await window.api.setSettings({ primaryLanguage: lang, directions })
    set({ settings: s })
  },

  async setPartnerLanguage(lang: string) {
    const cur = get().settings
    if (!cur) return
    const directions = {
      ...cur.directions,
      A: { ...cur.directions.A, targetLanguage: lang }
    }
    const s = await window.api.setSettings({ directions })
    set({ settings: s })
  },

  async updateDirection(id: DirectionId, partial: Partial<DirectionConfig>) {
    const cur = get().settings
    if (!cur) return
    const directions = {
      ...cur.directions,
      [id]: { ...cur.directions[id], ...partial }
    }
    const s = await window.api.setSettings({ directions })
    set({ settings: s })
  }
}))

function applyTheme(theme: 'dark' | 'light'): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
}
