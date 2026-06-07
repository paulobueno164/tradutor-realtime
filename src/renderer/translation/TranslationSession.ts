import type { RealtimeEvent, SessionStatus } from '@shared/types'
import type { AudioInputProfile, TranslationSessionSecretRequest } from '@shared/sessionConfig'
import {
  decideEchoGate,
  INITIAL_ECHO_GATE_STATE,
  LOOPBACK_ECHO_GATE_THRESHOLDS,
  type EchoGateState,
  type EchoGateThresholds
} from './echoGate'

const CALLS_URL = 'https://api.openai.com/v1/realtime/translations/calls'

export interface TranslationSessionOptions {
  inputDeviceId?: string | null
  providedStream?: MediaStream | null
  outputDeviceId: string
  targetLanguage: string
  sourceLanguage: string
  inputProfile: AudioInputProfile
  startMuted?: boolean
  echoGateThresholds?: EchoGateThresholds
  diagLabel?: string
  /**
   * Quando true, silencia automaticamente a track de entrada
   * enquanto o áudio traduzido está sendo reproduzido. Evita o feedback
   * loop quando a fonte de entrada (ex.: getDisplayMedia em uma janela)
   * acaba recapturando a própria tradução tocada nos alto-falantes.
   */
  enableEchoGate?: boolean
  onStatusChange?: (status: SessionStatus, detail?: string) => void
  onSourceDelta?: (text: string) => void
  onTranslatedDelta?: (text: string) => void
  onSourceCompleted?: (transcript: string) => void
  onTranslatedCompleted?: (transcript: string) => void
  onError?: (message: string) => void
  onInputLevel?: (level: number) => void
  onOutputLevel?: (level: number) => void
  onEchoGateChange?: (active: boolean) => void
}

export class TranslationSession {
  private pc: RTCPeerConnection | null = null
  private events: RTCDataChannel | null = null
  private inputStream: MediaStream | null = null
  private ownsInputStream = false
  private outputStream: MediaStream | null = null
  private audioEl: HTMLAudioElement | null = null
  private status: SessionStatus = 'idle'
  private muted: boolean
  private opts: TranslationSessionOptions
  private inputAnalyser: AnalyserNode | null = null
  private outputAnalyser: AnalyserNode | null = null
  private inputAudioContext: AudioContext | null = null
  private outputAudioContext: AudioContext | null = null
  private inputRafId: number | null = null
  private outputRafId: number | null = null
  private inputSourceNode: MediaStreamAudioSourceNode | null = null
  private outputSourceNode: MediaStreamAudioSourceNode | null = null

  private echoGate: EchoGateState = INITIAL_ECHO_GATE_STATE

  constructor(opts: TranslationSessionOptions) {
    this.opts = opts
    this.muted = Boolean(opts.startMuted)
  }

  getStatus(): SessionStatus {
    return this.status
  }

  isMuted(): boolean {
    return this.muted
  }

  private setStatus(s: SessionStatus, detail?: string): void {
    this.status = s
    this.opts.onStatusChange?.(s, detail)
  }

  async start(): Promise<void> {
    if (this.status !== 'idle' && this.status !== 'error') {
      throw new Error('Sessão já em execução')
    }
    this.setStatus('connecting')

    try {
      const secretConfig: TranslationSessionSecretRequest = {
        targetLanguage: this.opts.targetLanguage,
        sourceLanguage: this.opts.sourceLanguage,
        inputProfile: this.opts.inputProfile
      }
      const secretRes = await window.api.createClientSecret(secretConfig)
      this.log(
        `sessão: profile=${secretConfig.inputProfile} src=${secretConfig.sourceLanguage} tgt=${secretConfig.targetLanguage}`
      )
      const clientSecret = secretRes.client_secret
      if (!clientSecret) throw new Error('Falha ao obter client_secret')
      if (secretRes.expires_at) {
        const remainingMs = secretRes.expires_at * 1000 - Date.now()
        this.log(`client_secret válido por ~${Math.round(remainingMs / 1000)}s`)
      }

      if (this.opts.providedStream) {
        const audioTracks = this.opts.providedStream.getAudioTracks()
        if (audioTracks.length === 0) {
          throw new Error('A fonte selecionada não possui faixa de áudio. Escolha uma janela/aba com som ativo.')
        }
        const audioOnly = new MediaStream(audioTracks)
        this.inputStream = audioOnly
        this.ownsInputStream = false
      } else if (this.opts.inputDeviceId) {
        this.inputStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: { exact: this.opts.inputDeviceId },
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        })
        this.ownsInputStream = true
      } else {
        throw new Error('Fonte de áudio não definida (selecione um dispositivo ou uma janela).')
      }

      this.applyMuteToTracks()
      this.attachInputLevelMeter(this.inputStream)
      this.attachTrackDiagnostics(this.inputStream)

      this.pc = new RTCPeerConnection()
      this.events = this.pc.createDataChannel('oai-events')
      this.events.onmessage = (e): void => {
        try {
          const ev = JSON.parse(e.data) as RealtimeEvent
          this.onEvent(ev)
        } catch (err) {
          console.warn(this.tag('Erro parseando evento oai-events'), err)
        }
      }
      this.events.onerror = (e): void => {
        console.warn(this.tag('Erro no canal de eventos'), e)
      }
      this.events.onclose = (): void => {
        this.log('canal oai-events fechado')
      }

      for (const track of this.inputStream.getAudioTracks()) {
        this.pc.addTrack(track, this.inputStream)
      }

      this.audioEl = new Audio()
      this.audioEl.autoplay = true
      this.audioEl.muted = false
      this.audioEl.volume = 1.0

      this.pc.ontrack = async ({ streams }): Promise<void> => {
        const remote = streams[0]
        if (!remote || !this.audioEl) return
        this.outputStream = remote
        this.audioEl.srcObject = remote
        try {
          if (typeof (this.audioEl as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }).setSinkId === 'function') {
            await (this.audioEl as HTMLAudioElement & { setSinkId: (id: string) => Promise<void> }).setSinkId(this.opts.outputDeviceId)
          }
        } catch (err) {
          console.warn(this.tag('setSinkId falhou'), err)
        }
        try {
          await this.audioEl.play()
        } catch (err) {
          console.warn(this.tag('audio.play falhou'), err)
        }
        this.attachOutputLevelMeter(remote)
      }

      this.attachPeerDiagnostics()

      const offer = await this.pc.createOffer()
      await this.pc.setLocalDescription(offer)

      const sdpRes = await fetch(CALLS_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${clientSecret}`,
          'Content-Type': 'application/sdp'
        },
        body: offer.sdp ?? ''
      })

      if (!sdpRes.ok) {
        const text = await sdpRes.text().catch(() => '')
        throw new Error(`OpenAI SDP retornou ${sdpRes.status}: ${text || sdpRes.statusText}`)
      }

      const answerSdp = await sdpRes.text()
      await this.pc.setRemoteDescription({ type: 'answer', sdp: answerSdp })

      this.setStatus('active')
    } catch (err) {
      const msg = (err as Error).message || 'Falha desconhecida'
      this.setStatus('error', msg)
      this.opts.onError?.(msg)
      await this.stop()
      throw err
    }
  }

  private tag(msg: string): string {
    const lbl = this.opts.diagLabel ?? 'session'
    return `[${lbl}] ${msg}`
  }

  private log(msg: string): void {
    console.log(this.tag(msg))
  }

  private attachPeerDiagnostics(): void {
    const pc = this.pc
    if (!pc) return
    pc.addEventListener('iceconnectionstatechange', () => {
      const s = pc.iceConnectionState
      this.log(`iceConnectionState=${s}`)
      if ((s === 'failed' || s === 'disconnected') && this.status === 'active') {
        this.setStatus('error', `ICE: ${s}`)
        this.opts.onError?.(`Conexão ICE terminou: ${s}`)
      }
    })
    pc.addEventListener('connectionstatechange', () => {
      const s = pc.connectionState
      this.log(`connectionState=${s}`)
      if (s === 'failed' && this.status === 'active') {
        this.setStatus('error', `PeerConnection: ${s}`)
        this.opts.onError?.(`PeerConnection falhou: ${s}`)
      }
    })
    pc.addEventListener('signalingstatechange', () => {
      this.log(`signalingState=${pc.signalingState}`)
    })
    pc.addEventListener('icegatheringstatechange', () => {
      this.log(`iceGatheringState=${pc.iceGatheringState}`)
    })
  }

  private attachTrackDiagnostics(stream: MediaStream): void {
    stream.getAudioTracks().forEach((track, idx) => {
      this.log(
        `input track[${idx}] label="${track.label}" enabled=${track.enabled} muted=${track.muted} readyState=${track.readyState}`
      )
      track.addEventListener('mute', () => {
        this.log(`input track[${idx}] mute (sem dados de áudio chegando)`)
      })
      track.addEventListener('unmute', () => {
        this.log(`input track[${idx}] unmute`)
      })
      track.addEventListener('ended', () => {
        this.log(`input track[${idx}] ended (fonte foi encerrada)`)
        if (this.status === 'active') {
          const msg = 'A fonte de áudio foi encerrada (a janela capturada foi fechada/parou).'
          this.setStatus('error', msg)
          this.opts.onError?.(msg)
        }
      })
    })
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    this.applyMuteToTracks()
  }

  private applyMuteToTracks(): void {
    const effective = !this.muted && !this.echoGate.active
    this.inputStream?.getAudioTracks().forEach(t => {
      t.enabled = effective
    })
  }

  isEchoGateActive(): boolean {
    return this.echoGate.active
  }

  private updateEchoGate(next: EchoGateState): void {
    const prevActive = this.echoGate.active
    this.echoGate = next
    if (prevActive === next.active) return
    this.log(
      `echo gate ${next.active ? 'ON (input mutado por playback)' : 'OFF (input liberado)'}`
    )
    this.applyMuteToTracks()
    this.opts.onEchoGateChange?.(next.active)
  }

  async stop(): Promise<void> {
    this.detachInputLevelMeter()
    this.detachOutputLevelMeter()

    try {
      this.events?.close()
    } catch {
      // ignore
    }
    this.events = null

    try {
      this.pc?.close()
    } catch {
      // ignore
    }
    this.pc = null

    if (this.ownsInputStream) {
      this.inputStream?.getTracks().forEach(t => t.stop())
    }
    this.inputStream = null
    this.ownsInputStream = false
    this.outputStream = null

    if (this.audioEl) {
      try {
        this.audioEl.pause()
        this.audioEl.srcObject = null
      } catch {
        // ignore
      }
    }
    this.audioEl = null

    this.setStatus('idle')
  }

  private onEvent(ev: RealtimeEvent): void {
    if (ev.type === 'session.input_transcript.delta') {
      const delta = (ev as { delta: string }).delta
      this.opts.onSourceDelta?.(delta)
    } else if (ev.type === 'session.output_transcript.delta') {
      const delta = (ev as { delta: string }).delta
      this.opts.onTranslatedDelta?.(delta)
    } else if (ev.type === 'session.input_transcript.completed') {
      const t = ((ev as { transcript?: string }).transcript ?? '').trim()
      if (t) this.opts.onSourceCompleted?.(t)
    } else if (ev.type === 'session.output_transcript.completed') {
      const t = ((ev as { transcript?: string }).transcript ?? '').trim()
      if (t) this.opts.onTranslatedCompleted?.(t)
    } else if (ev.type === 'error') {
      const msg =
        (ev as { error?: { message?: string } }).error?.message ?? 'Erro desconhecido'
      this.opts.onError?.(msg)
      this.setStatus('error', msg)
    }
  }

  private attachInputLevelMeter(stream: MediaStream): void {
    if (!this.opts.onInputLevel) return
    try {
      this.inputAudioContext = new AudioContext()
      this.inputSourceNode = this.inputAudioContext.createMediaStreamSource(stream)
      this.inputAnalyser = this.inputAudioContext.createAnalyser()
      this.inputAnalyser.fftSize = 512
      this.inputSourceNode.connect(this.inputAnalyser)
      const buf = new Uint8Array(this.inputAnalyser.frequencyBinCount)
      const tick = (): void => {
        if (!this.inputAnalyser) return
        this.inputAnalyser.getByteTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128
          sum += v * v
        }
        const rms = Math.sqrt(sum / buf.length)
        this.opts.onInputLevel?.(Math.min(1, rms * 2))
        this.inputRafId = window.requestAnimationFrame(tick)
      }
      tick()
    } catch (err) {
      console.warn('Falha ao criar VU de entrada', err)
    }
  }

  private detachInputLevelMeter(): void {
    if (this.inputRafId != null) {
      window.cancelAnimationFrame(this.inputRafId)
      this.inputRafId = null
    }
    try {
      this.inputSourceNode?.disconnect()
    } catch {
      // ignore
    }
    this.inputSourceNode = null
    this.inputAnalyser = null
    try {
      this.inputAudioContext?.close()
    } catch {
      // ignore
    }
    this.inputAudioContext = null
  }

  private attachOutputLevelMeter(stream: MediaStream): void {
    const wantMeter = Boolean(this.opts.onOutputLevel)
    const wantGate = Boolean(this.opts.enableEchoGate)
    if (!wantMeter && !wantGate) return
    try {
      this.outputAudioContext = new AudioContext()
      this.outputSourceNode = this.outputAudioContext.createMediaStreamSource(stream)
      this.outputAnalyser = this.outputAudioContext.createAnalyser()
      this.outputAnalyser.fftSize = 512
      this.outputSourceNode.connect(this.outputAnalyser)
      const buf = new Uint8Array(this.outputAnalyser.frequencyBinCount)
      const tick = (): void => {
        if (!this.outputAnalyser) return
        this.outputAnalyser.getByteTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128
          sum += v * v
        }
        const rms = Math.sqrt(sum / buf.length)
        const level = Math.min(1, rms * 2)
        this.opts.onOutputLevel?.(level)
        if (wantGate) this.tickEchoGate(level)
        this.outputRafId = window.requestAnimationFrame(tick)
      }
      tick()
    } catch (err) {
      console.warn('Falha ao criar VU de saída', err)
    }
  }

  private tickEchoGate(level: number): void {
    const thresholds = this.opts.echoGateThresholds ?? LOOPBACK_ECHO_GATE_THRESHOLDS
    const next = decideEchoGate(this.echoGate, level, performance.now(), thresholds)
    if (next.active === this.echoGate.active && next.belowSince === this.echoGate.belowSince) {
      return
    }
    this.updateEchoGate(next)
  }

  private detachOutputLevelMeter(): void {
    if (this.outputRafId != null) {
      window.cancelAnimationFrame(this.outputRafId)
      this.outputRafId = null
    }
    try {
      this.outputSourceNode?.disconnect()
    } catch {
      // ignore
    }
    this.outputSourceNode = null
    this.outputAnalyser = null
    try {
      this.outputAudioContext?.close()
    } catch {
      // ignore
    }
    this.outputAudioContext = null
    if (this.echoGate.active) this.updateEchoGate(INITIAL_ECHO_GATE_STATE)
    else this.echoGate = INITIAL_ECHO_GATE_STATE
  }
}
