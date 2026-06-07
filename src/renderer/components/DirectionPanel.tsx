import { useCallback, useEffect, useMemo, useState } from 'react'
import type {
  DirectionConfig,
  DirectionId,
  InputSource,
  LoopbackSuppression,
  Mode
} from '@shared/types'
import {
  findNonCommunicationsTwin,
  type AudioDevice,
  type DefaultRouting,
  type VirtualTag
} from '@renderer/translation/DeviceManager'
import type { PttController } from '@renderer/translation/PttController'
import type { TranslationSession } from '@renderer/translation/TranslationSession'
import { useTranslationSession } from '@renderer/hooks/useTranslationSession'
import { DeviceSelector } from './DeviceSelector'
import { LanguageSelector } from './LanguageSelector'
import { AudioMeter } from './AudioMeter'
import { CaptionsView } from './CaptionsView'
import { StatusBadge } from './StatusBadge'
import { LoopbackPicker } from './LoopbackPicker'
import { labelOf, AUTO_DETECT_CODE } from '@shared/languages'

const COST_PER_MINUTE_USD = 0.034

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

function formatCost(sec: number): string {
  const usd = (sec / 60) * COST_PER_MINUTE_USD
  return `US$ ${usd.toFixed(3)}`
}

interface DirectionPanelProps {
  id: DirectionId
  title: string
  subtitle: string
  config: DirectionConfig
  onConfigChange: (partial: Partial<DirectionConfig>) => void
  devices: AudioDevice[]
  routing: DefaultRouting
  mode: Mode
  pttController: PttController
  hotkeyLabel: string
}

export function DirectionPanel({
  id,
  title,
  subtitle,
  config,
  onConfigChange,
  devices,
  routing,
  mode,
  pttController,
  hotkeyLabel
}: DirectionPanelProps): JSX.Element {
  const startMuted = id === 'A' && mode === 'ptt'
  // Direcao B sempre captura por janela (LoopbackPicker), independente
  // de quantos cables existem. Mais simples e funciona em qualquer caso.
  const inputSource: InputSource =
    id === 'B' ? 'loopback' : config.inputSource ?? 'device'

  const [loopbackStream, setLoopbackStream] = useState<MediaStream | null>(null)
  const [loopbackSuppression, setLoopbackSuppression] =
    useState<LoopbackSuppression | null>(null)

  const session = useTranslationSession({
    inputDeviceId: inputSource === 'device' ? config.inputDeviceId : null,
    providedStream: inputSource === 'loopback' ? loopbackStream : null,
    outputDeviceId: config.outputDeviceId,
    targetLanguage: config.targetLanguage,
    sourceLanguage: config.sourceLanguage,
    inputProfile: id === 'A' ? 'near_field' : 'far_field',
    startMuted,
    diagLabel: `dir-${id}`,
    // Echo gate só quando o SO não silencia o áudio original da janela.
    enableEchoGate: id === 'B' && loopbackSuppression?.active !== true,
    onSessionRef: useCallback(
      (s: TranslationSession | null) => {
        if (s) pttController.attachSession(id, s)
        else pttController.detachSession(id)
      },
      [id, pttController]
    )
  })

  useEffect(() => {
    return () => {
      pttController.detachSession(id)
    }
  }, [id, pttController])

  useEffect(() => {
    if (inputSource !== 'device') return
    if (session.status === 'active' || session.status === 'connecting') return
    const suggestion = routing[id].input
    if (!suggestion) return
    const currentValid = config.inputDeviceId
      ? devices.some(d => d.deviceId === config.inputDeviceId && d.kind === 'audioinput')
      : false
    if (!currentValid && suggestion.deviceId !== config.inputDeviceId) {
      onConfigChange({ inputDeviceId: suggestion.deviceId })
    }
  }, [routing, id, config.inputDeviceId, devices, onConfigChange, session.status, inputSource])

  useEffect(() => {
    if (session.status === 'active' || session.status === 'connecting') return
    const suggestion = routing[id].output
    if (id === 'A') {
      const currentDev = config.outputDeviceId
        ? devices.find(d => d.deviceId === config.outputDeviceId && d.kind === 'audiooutput')
        : null
      const currentIsVirtual = Boolean(currentDev?.isVirtual)
      if (!currentIsVirtual && suggestion && suggestion.deviceId !== config.outputDeviceId) {
        onConfigChange({ outputDeviceId: suggestion.deviceId })
      }
      return
    }
    if (config.outputDeviceId) return
    if (suggestion) onConfigChange({ outputDeviceId: suggestion.deviceId })
  }, [routing, id, config.outputDeviceId, devices, onConfigChange, session.status])

  useEffect(() => {
    if (id !== 'B') return
    if (session.status === 'active' || session.status === 'connecting') return
    if (!config.outputDeviceId) return
    const current = devices.find(
      d => d.deviceId === config.outputDeviceId && d.kind === 'audiooutput'
    )
    if (!current?.isCommunications) return
    const twin = findNonCommunicationsTwin(devices, current)
    if (twin && twin.deviceId !== config.outputDeviceId) {
      onConfigChange({ outputDeviceId: twin.deviceId })
    }
  }, [id, devices, config.outputDeviceId, onConfigChange, session.status])

  const isRunning = session.status === 'active' || session.status === 'connecting'
  const recommendedInputTag: VirtualTag = null
  const recommendedOutputTag: VirtualTag = id === 'A' ? 'cable-a-in' : null

  const sourceLabel = useMemo(() => {
    const src = config.sourceLanguage === AUTO_DETECT_CODE
      ? 'Auto'
      : labelOf(config.sourceLanguage)
    return `Original (${src})`
  }, [config.sourceLanguage])

  const translatedLabel = useMemo(() => {
    return `Tradução (${labelOf(config.targetLanguage)})`
  }, [config.targetLanguage])

  const handleLoopbackSelected = useCallback(
    (stream: MediaStream | null, label: string | null) => {
      setLoopbackStream(stream)
      if (label !== undefined) {
        onConfigChange({ loopbackLabel: label ?? undefined })
      }
    },
    [onConfigChange]
  )

  const handleSuppressionDetected = useCallback(
    (state: LoopbackSuppression | null) => {
      setLoopbackSuppression(state)
    },
    []
  )

  const canStart =
    Boolean(config.outputDeviceId) &&
    (inputSource === 'device'
      ? Boolean(config.inputDeviceId)
      : Boolean(loopbackStream))

  const isB = id === 'B'

  return (
    <section className="direction-panel">
      <header className="direction-panel__header">
        <div>
          <h2 className="direction-panel__title">
            <span className="direction-panel__badge">{id}</span>
            {title}
          </h2>
          <p className="direction-panel__subtitle">{subtitle}</p>
        </div>
        <StatusBadge status={session.status} error={session.error} />
      </header>

      <div className="direction-panel__grid">
        {!isB && inputSource === 'device' && (
          <DeviceSelector
            label="Captura (mic físico)"
            devices={devices}
            kind="audioinput"
            value={config.inputDeviceId}
            onChange={v => onConfigChange({ inputDeviceId: v })}
            highlightTag={recommendedInputTag}
            disabled={isRunning}
          />
        )}
        {!isB && inputSource === 'loopback' && (
          <LoopbackPicker
            label="Captura (áudio do app de chamada)"
            initialLabel={config.loopbackLabel}
            disabled={isRunning}
            onStreamSelected={handleLoopbackSelected}
            onSuppressionDetected={handleSuppressionDetected}
          />
        )}
        {isB && (
          <LoopbackPicker
            label="Captura (janela do app de chamada)"
            initialLabel={config.loopbackLabel}
            disabled={isRunning}
            onStreamSelected={handleLoopbackSelected}
            onSuppressionDetected={handleSuppressionDetected}
          />
        )}
        <DeviceSelector
          label={
            id === 'A'
              ? 'Saída → app de chamada (CABLE Input)'
              : 'Reprodução (onde tocar a tradução)'
          }
          hint={
            id === 'A'
              ? 'A tradução é injetada no CABLE Input para o app de chamada captar como mic. Você NÃO vai se ouvir traduzido.'
              : 'Selecione o dispositivo (fones) onde você quer ouvir a tradução. Evite dispositivos "Communications -" — eles disparam ducking do Windows e cortam a tradução quando você fala.'
          }
          devices={devices}
          kind="audiooutput"
          value={config.outputDeviceId}
          onChange={v => onConfigChange({ outputDeviceId: v })}
          highlightTag={recommendedOutputTag}
          disabled={isRunning}
          onlyVirtual={id === 'A'}
          emptyMessage={
            id === 'A'
              ? 'VB-CABLE não encontrado. Instale o VB-CABLE para usar a Direção A.'
              : undefined
          }
        />
        {!isB && (
          <LanguageSelector
            label="Para (destino)"
            value={config.targetLanguage}
            onChange={v => onConfigChange({ targetLanguage: v })}
            mode="output"
            disabled={isRunning}
          />
        )}
        {isB && (
          <>
            <LanguageSelector
              label="De (origem) — escolha o idioma da chamada"
              value={config.sourceLanguage}
              onChange={v => onConfigChange({ sourceLanguage: v })}
              mode="input"
              disabled={isRunning}
            />
            <LanguageSelector
              label="Para (destino) — idioma em que você ouve"
              value={config.targetLanguage}
              onChange={v => onConfigChange({ targetLanguage: v })}
              mode="output"
              disabled={isRunning}
            />
          </>
        )}
      </div>

      {isB && loopbackStream && (
        <div className="direction-panel__autoinfo">
          <div
            className={`autoinfo-row ${
              loopbackSuppression?.active ? 'is-ok' : 'is-warn'
            }`}
          >
            <span className="autoinfo-label">Áudio original:</span>
            <span className="autoinfo-value">
              {loopbackSuppression?.active
                ? 'silenciado automaticamente durante a tradução'
                : 'tocando em paralelo — abaixe o volume do app de chamada no Volume Mixer'}
            </span>
          </div>
        </div>
      )}

      <div className="direction-panel__controls">
        {session.status === 'idle' || session.status === 'error' ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => void session.start()}
            disabled={!canStart}
          >
            ▶ Iniciar tradução
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => void session.stop()}
          >
            ■ Parar
          </button>
        )}
        <button type="button" className="btn btn--ghost" onClick={session.clearCaptions}>
          Limpar legendas
        </button>
        {id === 'A' && mode === 'ptt' && isRunning && (
          <div className="ptt-hint">
            Segure <kbd>{hotkeyLabel}</kbd> para falar
          </div>
        )}
        {id === 'B' && isRunning && (
          <div className="ptt-hint">
            Captura automática: traduz assim que detecta áudio na fonte.
          </div>
        )}
      </div>

      <div className="direction-panel__meters">
        <div className="meter-row">
          <span className="meter-label">
            Entrada
            {isB && session.echoGateActive && (
              <span
                className="echo-gate-pill"
                title="Entrada silenciada automaticamente para evitar o feedback loop (a tradução está tocando)."
              >
                anti-eco ativo
              </span>
            )}
          </span>
          <AudioMeter level={session.inputLevel} />
        </div>
        <div className="meter-row">
          <span className="meter-label">Saída traduzida</span>
          <AudioMeter level={session.outputLevel} />
        </div>
      </div>

      {session.error && (
        <div className="alert alert--error">
          <strong>Erro: </strong>
          {session.error}
        </div>
      )}

      {isRunning && (
        <div className="direction-panel__stats">
          <span>⏱ {formatElapsed(session.elapsedSec)}</span>
          <span>💲 estimado: {formatCost(session.elapsedSec)}</span>
        </div>
      )}

      <CaptionsView
        sourceEntries={session.sourceEntries}
        translatedEntries={session.translatedEntries}
        liveSource={session.liveSource}
        liveTranslated={session.liveTranslated}
        sourceLabel={sourceLabel}
        translatedLabel={translatedLabel}
      />
    </section>
  )
}
