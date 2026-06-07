import { useEffect, useState } from 'react'
import type { Mode, PttHotkeys } from '@shared/types'
import { HotkeyRecorder } from './HotkeyRecorder'

interface SettingsDrawerProps {
  open: boolean
  mode: Mode
  hotkeys: PttHotkeys
  hasApiKey: boolean
  theme: 'dark' | 'light'
  onClose: () => void
  onSaveApiKey: (key: string) => Promise<void>
  onChangeMode: (mode: Mode) => Promise<void>
  onChangeHotkeys: (hotkeys: PttHotkeys) => Promise<void>
  onChangeTheme: (theme: 'dark' | 'light') => Promise<void>
  onOpenSetup: () => void
}

export function SettingsDrawer({
  open,
  mode,
  hotkeys,
  hasApiKey,
  theme,
  onClose,
  onSaveApiKey,
  onChangeMode,
  onChangeHotkeys,
  onChangeTheme,
  onOpenSetup
}: SettingsDrawerProps): JSX.Element | null {
  const [localHotkeys, setLocalHotkeys] = useState<PttHotkeys>(hotkeys)
  const [apiKey, setApiKey] = useState('')
  const [savingApi, setSavingApi] = useState(false)
  const [apiSaved, setApiSaved] = useState(false)

  useEffect(() => {
    setLocalHotkeys(hotkeys)
  }, [hotkeys, open])

  useEffect(() => {
    if (!open) {
      setApiKey('')
      setApiSaved(false)
    }
  }, [open])

  if (!open) return null

  const hotkeysChanged = localHotkeys.A !== hotkeys.A || localHotkeys.B !== hotkeys.B

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <aside
        className="drawer"
        onMouseDown={e => e.stopPropagation()}
      >
        <header className="drawer__header">
          <h2>Configurações</h2>
          <button type="button" className="modal__close" onClick={onClose}>
            ✕
          </button>
        </header>

        <section className="drawer__section">
          <h3>Chave da OpenAI</h3>
          <p className="muted">
            {hasApiKey
              ? 'Já há uma chave salva. Digite uma nova abaixo para substituí-la.'
              : 'Nenhuma chave salva ainda.'}
          </p>
          <label className="field">
            <input
              type="password"
              placeholder="sk-..."
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              className="field__input"
              autoComplete="off"
            />
          </label>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!apiKey.trim() || savingApi}
            onClick={async () => {
              setSavingApi(true)
              try {
                await onSaveApiKey(apiKey.trim())
                setApiKey('')
                setApiSaved(true)
                window.setTimeout(() => setApiSaved(false), 2500)
              } finally {
                setSavingApi(false)
              }
            }}
          >
            {savingApi ? 'Salvando...' : 'Salvar chave'}
          </button>
          {apiSaved && <div className="alert alert--success">Chave salva.</div>}
        </section>

        <section className="drawer__section">
          <h3>Modo (Direção A — eu falo)</h3>
          <p className="muted">
            Define como sua voz é capturada: contínua (detecta a fala automaticamente) ou push-to-talk
            (segure uma tecla para falar). A Direção B sempre captura automaticamente.
          </p>
          <div className="mode-toggle">
            <button
              type="button"
              className={`mode-toggle__btn ${mode === 'continuous' ? 'is-active' : ''}`}
              onClick={() => void onChangeMode('continuous')}
            >
              Contínuo
            </button>
            <button
              type="button"
              className={`mode-toggle__btn ${mode === 'ptt' ? 'is-active' : ''}`}
              onClick={() => void onChangeMode('ptt')}
            >
              Push-to-talk
            </button>
          </div>
        </section>

        <section className="drawer__section">
          <h3>Hotkey de Push-to-talk</h3>
          <p className="muted">
            Atalho global. Funciona mesmo quando o Tradutor não está em foco.
          </p>
          <HotkeyRecorder
            label="Direção A (eu falo)"
            value={localHotkeys.A}
            onChange={v => setLocalHotkeys(h => ({ ...h, A: v }))}
          />
          {hotkeysChanged && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void onChangeHotkeys(localHotkeys)}
            >
              Aplicar hotkey
            </button>
          )}
        </section>

        <section className="drawer__section">
          <h3>Tema</h3>
          <div className="mode-toggle">
            <button
              type="button"
              className={`mode-toggle__btn ${theme === 'dark' ? 'is-active' : ''}`}
              onClick={() => void onChangeTheme('dark')}
            >
              Escuro
            </button>
            <button
              type="button"
              className={`mode-toggle__btn ${theme === 'light' ? 'is-active' : ''}`}
              onClick={() => void onChangeTheme('light')}
            >
              Claro
            </button>
          </div>
        </section>

        <section className="drawer__section">
          <h3>Assistente de configuração</h3>
          <button type="button" className="btn btn--secondary" onClick={onOpenSetup}>
            Reabrir assistente
          </button>
        </section>
      </aside>
    </div>
  )
}
