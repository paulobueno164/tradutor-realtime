import { ipcMain, shell } from 'electron'
import { join } from 'node:path'
import type { DirectionId, SystemPanelTarget } from '@shared/types'
import type { TranslationSessionSecretRequest } from '@shared/sessionConfig'
import { createTranslationClientSecret } from './openaiClient'
import {
  getSettings,
  setSettings,
  hasApiKey,
  getApiKey,
  setApiKey
} from './settingsStore'
import {
  registerPttHotkey,
  unregisterPttHotkey,
  unregisterAll
} from './pttHotkeys'
import {
  listLoopbackSources,
  selectLoopbackSource,
  clearLoopbackSource
} from './loopbackSources'

export function registerIpcHandlers(): void {
  ipcMain.handle('session:create-secret', async (_e, config: TranslationSessionSecretRequest) => {
    const apiKey = getApiKey()
    if (!apiKey) {
      throw new Error('Chave de API não configurada. Abra Configurações e informe sua OPENAI_API_KEY.')
    }
    return createTranslationClientSecret({ apiKey, ...config })
  })

  ipcMain.handle('settings:get', () => getSettings())

  ipcMain.handle('settings:set', (_e, partial) => setSettings(partial))

  ipcMain.handle('apikey:has', () => hasApiKey())

  ipcMain.handle('apikey:set', (_e, key: string) => setApiKey(key))

  ipcMain.handle(
    'ptt:register',
    (_e, direction: DirectionId, accelerator: string) =>
      registerPttHotkey(direction, accelerator)
  )

  ipcMain.handle('ptt:unregister-all', () => {
    unregisterAll()
  })

  ipcMain.handle('ptt:unregister', (_e, direction: DirectionId) => {
    unregisterPttHotkey(direction)
  })

  ipcMain.handle('shell:open-external', async (_e, url: string) => {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return
    await shell.openExternal(url)
  })

  ipcMain.handle('system:open', async (_e, target: SystemPanelTarget) => {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'Disponível apenas no Windows.' }
    }
    try {
      if (target === 'volume-mixer') {
        await shell.openExternal('ms-settings:apps-volume')
        return { ok: true }
      }
      if (target === 'sound-control-panel') {
        const sysDir = process.env.SystemRoot
          ? join(process.env.SystemRoot, 'System32')
          : 'C:\\Windows\\System32'
        const cplPath = join(sysDir, 'mmsys.cpl')
        const err = await shell.openPath(cplPath)
        if (err) return { ok: false, error: err }
        return { ok: true }
      }
      return { ok: false, error: 'Alvo desconhecido.' }
    } catch (e) {
      return { ok: false, error: (e as Error).message }
    }
  })

  ipcMain.handle('loopback:list-sources', () => listLoopbackSources())

  ipcMain.handle('loopback:select-source', (_e, id: string) => {
    selectLoopbackSource(id)
  })

  ipcMain.handle('loopback:clear-source', () => {
    clearLoopbackSource()
  })
}
