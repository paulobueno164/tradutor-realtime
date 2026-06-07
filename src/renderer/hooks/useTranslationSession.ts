import { useCallback, useEffect, useRef, useState } from 'react'
import { TranslationSession } from '@renderer/translation/TranslationSession'
import {
  INITIAL_STREAM_STATE,
  appendDelta,
  clearStream,
  commit,
  type TranscriptEntry,
  type TranscriptStreamState
} from '@renderer/translation/transcriptStream'
import type { SessionStatus } from '@shared/types'
import type { AudioInputProfile } from '@shared/sessionConfig'

export type CaptionEntry = TranscriptEntry

export interface UseTranslationSessionParams {
  inputDeviceId: string | null
  providedStream?: MediaStream | null
  outputDeviceId: string | null
  targetLanguage: string
  sourceLanguage: string
  inputProfile: AudioInputProfile
  startMuted: boolean
  diagLabel?: string
  enableEchoGate?: boolean
  onSessionRef?: (session: TranslationSession | null) => void
}

export interface UseTranslationSessionResult {
  status: SessionStatus
  error: string | null
  liveSource: string
  liveTranslated: string
  sourceEntries: TranscriptEntry[]
  translatedEntries: TranscriptEntry[]
  inputLevel: number
  outputLevel: number
  echoGateActive: boolean
  startedAt: number | null
  elapsedSec: number
  start: () => Promise<void>
  stop: () => Promise<void>
  clearCaptions: () => void
}

export function useTranslationSession(
  params: UseTranslationSessionParams
): UseTranslationSessionResult {
  const [status, setStatus] = useState<SessionStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [sourceStream, setSourceStream] =
    useState<TranscriptStreamState>(INITIAL_STREAM_STATE)
  const [translatedStream, setTranslatedStream] =
    useState<TranscriptStreamState>(INITIAL_STREAM_STATE)
  const [inputLevel, setInputLevel] = useState(0)
  const [outputLevel, setOutputLevel] = useState(0)
  const [echoGateActive, setEchoGateActive] = useState(false)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsedSec, setElapsedSec] = useState(0)

  const sessionRef = useRef<TranslationSession | null>(null)

  const start = useCallback(async () => {
    if (sessionRef.current) return
    const hasStream = Boolean(params.providedStream)
    const hasDevice = Boolean(params.inputDeviceId)
    if (!hasStream && !hasDevice) {
      setError('Selecione um dispositivo de captura ou uma fonte (janela) antes de iniciar.')
      setStatus('error')
      return
    }
    if (!params.outputDeviceId) {
      setError('Selecione um dispositivo de saída antes de iniciar.')
      setStatus('error')
      return
    }
    setError(null)
    setSourceStream(prev => clearStream(prev))
    setTranslatedStream(prev => clearStream(prev))

    const session = new TranslationSession({
      inputDeviceId: params.inputDeviceId ?? undefined,
      providedStream: params.providedStream ?? undefined,
      outputDeviceId: params.outputDeviceId,
      targetLanguage: params.targetLanguage,
      sourceLanguage: params.sourceLanguage,
      inputProfile: params.inputProfile,
      startMuted: params.startMuted,
      diagLabel: params.diagLabel,
      enableEchoGate: params.enableEchoGate,
      onStatusChange: (s, detail) => {
        setStatus(s)
        if (s === 'error') setError(detail ?? 'Erro desconhecido')
      },
      onSourceDelta: delta => {
        setSourceStream(prev => appendDelta(prev, delta))
      },
      onTranslatedDelta: delta => {
        setTranslatedStream(prev => appendDelta(prev, delta))
      },
      onSourceCompleted: transcript => {
        setSourceStream(prev => commit(prev, transcript, Date.now()))
      },
      onTranslatedCompleted: transcript => {
        setTranslatedStream(prev => commit(prev, transcript, Date.now()))
      },
      onError: msg => {
        setError(msg)
      },
      onInputLevel: setInputLevel,
      onOutputLevel: setOutputLevel,
      onEchoGateChange: setEchoGateActive
    })

    sessionRef.current = session
    params.onSessionRef?.(session)

    try {
      setStartedAt(Date.now())
      await session.start()
    } catch (err) {
      setError((err as Error).message)
      sessionRef.current = null
      params.onSessionRef?.(null)
      setStartedAt(null)
    }
  }, [
    params.inputDeviceId,
    params.providedStream,
    params.outputDeviceId,
    params.targetLanguage,
    params.sourceLanguage,
    params.inputProfile,
    params.startMuted,
    params.diagLabel,
    params.enableEchoGate,
    params.onSessionRef
  ])

  const stop = useCallback(async () => {
    const session = sessionRef.current
    sessionRef.current = null
    params.onSessionRef?.(null)
    setStartedAt(null)
    setInputLevel(0)
    setOutputLevel(0)
    setEchoGateActive(false)
    if (session) await session.stop()
  }, [params.onSessionRef])

  const clearCaptions = useCallback(() => {
    setSourceStream(prev => clearStream(prev))
    setTranslatedStream(prev => clearStream(prev))
  }, [])

  useEffect(() => {
    if (!startedAt) {
      setElapsedSec(0)
      return
    }
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000))
    }, 1000)
    return () => window.clearInterval(id)
  }, [startedAt])

  useEffect(() => {
    return () => {
      sessionRef.current?.stop()
      sessionRef.current = null
    }
  }, [])

  return {
    status,
    error,
    liveSource: sourceStream.pending,
    liveTranslated: translatedStream.pending,
    sourceEntries: sourceStream.entries,
    translatedEntries: translatedStream.entries,
    inputLevel,
    outputLevel,
    echoGateActive,
    startedAt,
    elapsedSec,
    start,
    stop,
    clearCaptions
  }
}
