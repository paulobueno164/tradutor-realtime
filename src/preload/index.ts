import { contextBridge, ipcRenderer } from 'electron'
import type {
  IpcApi,
  AppSettings,
  PttEventPayload,
  ClientSecretResponse,
  DirectionId,
  LoopbackSource,
  SystemPanelTarget
} from '@shared/types'
import type { TranslationSessionSecretRequest } from '@shared/sessionConfig'

const api: IpcApi = {
  createClientSecret: (config: TranslationSessionSecretRequest): Promise<ClientSecretResponse> =>
    ipcRenderer.invoke('session:create-secret', config),

  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),

  setSettings: (partial: Partial<AppSettings>): Promise<AppSettings> =>
    ipcRenderer.invoke('settings:set', partial),

  hasApiKey: (): Promise<boolean> => ipcRenderer.invoke('apikey:has'),

  setApiKey: (key: string): Promise<boolean> => ipcRenderer.invoke('apikey:set', key),

  registerPttHotkey: (direction: DirectionId, accelerator: string) =>
    ipcRenderer.invoke('ptt:register', direction, accelerator),

  unregisterPttHotkeys: (): Promise<void> => ipcRenderer.invoke('ptt:unregister-all'),

  onPttEvent: (handler: (payload: PttEventPayload) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, payload: PttEventPayload): void =>
      handler(payload)
    ipcRenderer.on('ptt:event', listener)
    return () => {
      ipcRenderer.removeListener('ptt:event', listener)
    }
  },

  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:open-external', url),

  openSystemPanel: (target: SystemPanelTarget) =>
    ipcRenderer.invoke('system:open', target),

  listLoopbackSources: (): Promise<LoopbackSource[]> =>
    ipcRenderer.invoke('loopback:list-sources'),

  selectLoopbackSource: (id: string): Promise<void> =>
    ipcRenderer.invoke('loopback:select-source', id),

  clearLoopbackSource: (): Promise<void> => ipcRenderer.invoke('loopback:clear-source')
}

contextBridge.exposeInMainWorld('api', api)
