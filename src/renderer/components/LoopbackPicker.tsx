import { useCallback, useEffect, useState } from 'react'
import type { LoopbackSource, LoopbackSuppression, LoopbackSuppressionReason } from '@shared/types'
import { SourcePickerModal } from './SourcePickerModal'

interface LoopbackPickerProps {
  label?: string
  disabled?: boolean
  initialLabel?: string
  onStreamSelected: (stream: MediaStream | null, label: string | null) => void
  onSuppressionDetected?: (state: LoopbackSuppression | null) => void
}

type AugmentedMediaTrackSettings = MediaTrackSettings & {
  suppressLocalAudioPlayback?: boolean
  displaySurface?: string
}

function probeSuppression(track: MediaStreamTrack): LoopbackSuppression {
  let settings: AugmentedMediaTrackSettings = {}
  try {
    settings = track.getSettings() as AugmentedMediaTrackSettings
  } catch {
    // older runtimes may throw; treat as not active
  }
  const active = settings.suppressLocalAudioPlayback === true
  const displaySurface = settings.displaySurface
  if (active) {
    return { active: true, displaySurface }
  }
  let reason: LoopbackSuppressionReason = 'unknown'
  if (displaySurface === 'window' || displaySurface === 'monitor') {
    reason = 'native-app'
  } else if (displaySurface) {
    reason = 'not-supported'
  }
  return { active: false, reason, displaySurface }
}

export function LoopbackPicker({
  label = 'Áudio da janela do app de chamada',
  disabled,
  initialLabel,
  onStreamSelected,
  onSuppressionDetected
}: LoopbackPickerProps): JSX.Element {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [sourceLabel, setSourceLabel] = useState<string | null>(initialLabel ?? null)
  const [picking, setPicking] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const captureFromSource = useCallback(
    async (source: LoopbackSource) => {
      setPicking(true)
      setError(null)
      try {
        await window.api.selectLoopbackSource(source.id)

        const display = await navigator.mediaDevices.getDisplayMedia({
          video: {
            frameRate: 1,
            width: { ideal: 1 },
            height: { ideal: 1 }
          },
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            // Chromium 109+: pede ao SO para parar de reproduzir
            // localmente o áudio enquanto está sendo capturado.
            suppressLocalAudioPlayback: true
          } as MediaTrackConstraints
        })

        const audioTracks = display.getAudioTracks()
        display.getVideoTracks().forEach(t => t.stop())

        if (audioTracks.length === 0) {
          setError(
            'A fonte selecionada não tem áudio ativo. Verifique se há som tocando nessa janela ' +
              'e tente novamente.'
          )
          onStreamSelected(null, null)
          setStream(null)
          setSourceLabel(null)
          onSuppressionDetected?.(null)
          return
        }

        const audioStream = new MediaStream(audioTracks)
        stream?.getTracks().forEach(t => t.stop())

        setStream(audioStream)
        setSourceLabel(source.name)
        onStreamSelected(audioStream, source.name)
        onSuppressionDetected?.(probeSuppression(audioTracks[0]))
      } catch (err) {
        const msg = (err as Error).message || 'Falha ao capturar áudio.'
        if (!msg.includes('NotAllowedError') && !msg.toLowerCase().includes('permission')) {
          setError(msg)
        }
        await window.api.clearLoopbackSource().catch(() => undefined)
      } finally {
        setPicking(false)
      }
    },
    [onStreamSelected, stream]
  )

  const openPicker = useCallback(() => {
    setModalOpen(true)
  }, [])

  const handleSelect = useCallback(
    (source: LoopbackSource) => {
      setModalOpen(false)
      void captureFromSource(source)
    },
    [captureFromSource]
  )

  const clear = useCallback(() => {
    stream?.getTracks().forEach(t => t.stop())
    setStream(null)
    setSourceLabel(null)
    setError(null)
    onStreamSelected(null, null)
    onSuppressionDetected?.(null)
    void window.api.clearLoopbackSource().catch(() => undefined)
  }, [onStreamSelected, onSuppressionDetected, stream])

  useEffect(() => {
    return () => {
      stream?.getTracks().forEach(t => t.stop())
    }
  }, [stream])

  return (
    <div className="loopback-picker">
      <div className="field-label">{label}</div>
      {stream ? (
        <div className="loopback-picker__active">
          <div className="loopback-picker__source">
            <span className="loopback-picker__dot" />
            <span title={sourceLabel ?? ''}>{sourceLabel}</span>
          </div>
          <div className="loopback-picker__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={openPicker}
              disabled={disabled || picking}
            >
              Trocar
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={clear}
              disabled={disabled}
            >
              Limpar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn--secondary loopback-picker__pick"
          onClick={openPicker}
          disabled={disabled || picking}
        >
          {picking ? 'Capturando áudio...' : '🎯 Selecionar janela do app de chamada'}
        </button>
      )}
      {sourceLabel && !stream && (
        <div className="loopback-picker__hint">
          Última fonte usada: <strong>{sourceLabel}</strong>
        </div>
      )}
      {error && <div className="alert alert--error">{error}</div>}

      <SourcePickerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSelect={handleSelect}
      />
    </div>
  )
}
