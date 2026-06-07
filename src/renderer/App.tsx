import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSettingsStore } from './store/settings'
import { useDevices } from './hooks/useDevices'
import { PttController } from './translation/PttController'
import { DirectionPanel } from './components/DirectionPanel'
import { ModeToggle } from './components/ModeToggle'
import { SetupWizard } from './components/SetupWizard'
import { SettingsDrawer } from './components/SettingsDrawer'
import type { DirectionConfig, DirectionId, Mode, PttHotkeys } from '@shared/types'

export function App(): JSX.Element {
  const { loaded, settings, load, saveApiKey, setMode, setHotkeys, setTheme, setFirstRunCompleted, updateDirection } =
    useSettingsStore()

  const devices = useDevices()
  const [showWizard, setShowWizard] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [hotkeyError, setHotkeyError] = useState<string | null>(null)

  const pttRef = useRef<PttController | null>(null)
  if (!pttRef.current) pttRef.current = new PttController()
  const ptt = pttRef.current

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!loaded || !settings) return
    ptt.start()
    return () => {
      void ptt.stop()
    }
  }, [loaded, settings, ptt])

  useEffect(() => {
    if (!settings) return
    ptt.setMode(settings.mode)
  }, [settings, ptt])

  useEffect(() => {
    if (!settings) return
    void (async () => {
      const res = await ptt.setHotkeys(settings.hotkeys)
      const errs = [res.A.error, res.B.error].filter(Boolean) as string[]
      setHotkeyError(errs.length ? errs.join('; ') : null)
    })()
  }, [settings?.hotkeys.A, settings?.hotkeys.B, ptt])

  useEffect(() => {
    if (!loaded || !settings) return
    if (!settings.firstRunCompleted) setShowWizard(true)
  }, [loaded, settings])

  useEffect(() => {
    if (!loaded || !settings) return
    if (!devices.permissionRequested && devices.devices.every(d => !d.label)) {
      void devices.requestPermission()
    }
  }, [loaded, settings, devices])

  const handleConfigChange = useCallback(
    (id: DirectionId) => (partial: Partial<DirectionConfig>) => {
      void updateDirection(id, partial)
    },
    [updateDirection]
  )

  const handleModeChange = useCallback(
    async (m: Mode) => {
      await setMode(m)
    },
    [setMode]
  )

  const handleHotkeysChange = useCallback(
    async (h: PttHotkeys) => {
      await setHotkeys(h)
    },
    [setHotkeys]
  )

  const handleSaveApiKey = useCallback(
    async (key: string) => {
      await saveApiKey(key)
    },
    [saveApiKey]
  )

  const handleCloseWizard = useCallback(async () => {
    setShowWizard(false)
    await setFirstRunCompleted(true)
  }, [setFirstRunCompleted])

  const apiMissing = useMemo(() => loaded && settings && !settings.hasApiKey, [loaded, settings])

  if (!loaded || !settings) {
    return (
      <div className="app-loading">
        <div className="spinner" />
        <p>Carregando...</p>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app__topbar">
        <div className="app__brand">
          <span className="app__brand-dot" />
          <span className="app__brand-name">Tradutor Realtime</span>
          <span className="app__brand-meta">tradução bidirecional</span>
        </div>
        <div className="app__topbar-actions">
          <ModeToggle mode={settings.mode} onChange={(m) => void handleModeChange(m)} />
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setShowSettings(true)}
            title="Configurações"
          >
            ⚙ Configurações
          </button>
        </div>
      </header>

      {apiMissing && (
        <div className="banner banner--warn">
          <span>Nenhuma chave da OpenAI configurada.</span>
          <button type="button" className="btn btn--link" onClick={() => setShowWizard(true)}>
            Configurar agora →
          </button>
        </div>
      )}

      {devices.vbCable.cablePairsCount === 0 && (
        <div className="banner banner--info">
          <span>Nenhum cabo de áudio virtual detectado. Sem cabos, nem a Direção A (sua voz traduzida vira mic da chamada) nem a Direção B (interceptar áudio da chamada) funcionam.</span>
          <button type="button" className="btn btn--link" onClick={() => setShowWizard(true)}>
            Instalar →
          </button>
        </div>
      )}

      {(() => {
        const bOut = settings.directions.B.outputDeviceId
        const dev = bOut
          ? devices.devices.find(d => d.deviceId === bOut && d.kind === 'audiooutput')
          : null
        if (!dev?.isCommunications) return null
        return (
          <div className="banner banner--warn">
            <span>
              A Direção B está tocando em um dispositivo <code>Communications - ...</code>.
              O Windows abaixa o volume da tradução quando você fala. Troque para o equivalente "normal".
            </span>
            <button
              type="button"
              className="btn btn--link"
              onClick={() => {
                setShowSettings(false)
                setShowWizard(true)
              }}
            >
              Como corrigir →
            </button>
          </div>
        )
      })()}

      {hotkeyError && settings.mode === 'ptt' && (
        <div className="banner banner--warn">
          <span>Hotkey indisponível: {hotkeyError}</span>
          <button type="button" className="btn btn--link" onClick={() => setShowSettings(true)}>
            Mudar atalhos →
          </button>
        </div>
      )}

      <main className="app__main">
        <DirectionPanel
          id="A"
          title="Eu falo → o outro ouve"
          subtitle="Captura seu mic, traduz e envia para o app de chamada."
          config={settings.directions.A}
          onConfigChange={handleConfigChange('A')}
          devices={devices.devices}
          routing={devices.routing}
          mode={settings.mode}
          pttController={ptt}
          hotkeyLabel={settings.hotkeys.A}
        />
        <DirectionPanel
          id="B"
          title="Outro fala → eu ouço"
          subtitle="Captura o áudio do app de chamada, traduz e toca nos seus fones."
          config={settings.directions.B}
          onConfigChange={handleConfigChange('B')}
          devices={devices.devices}
          routing={devices.routing}
          mode={settings.mode}
          pttController={ptt}
          hotkeyLabel={settings.hotkeys.B}
        />
      </main>

      <footer className="app__footer">
        <span>Tradutor Realtime · captura, traduz e injeta áudio na chamada</span>
        <span>Preço estimado: US$ 0,034/min por direção</span>
      </footer>

      {showWizard && (
        <SetupWizard
          vbCable={devices.vbCable}
          hasApiKey={settings.hasApiKey}
          onSaveApiKey={handleSaveApiKey}
          onRefreshDevices={devices.refresh}
          onClose={handleCloseWizard}
        />
      )}

      <SettingsDrawer
        open={showSettings}
        mode={settings.mode}
        hotkeys={settings.hotkeys}
        hasApiKey={settings.hasApiKey}
        theme={settings.theme}
        onClose={() => setShowSettings(false)}
        onSaveApiKey={handleSaveApiKey}
        onChangeMode={handleModeChange}
        onChangeHotkeys={handleHotkeysChange}
        onChangeTheme={setTheme}
        onOpenSetup={() => {
          setShowSettings(false)
          setShowWizard(true)
        }}
      />
    </div>
  )
}
