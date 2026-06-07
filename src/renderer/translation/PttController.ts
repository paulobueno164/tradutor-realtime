import type { DirectionId, PttEventPayload } from '@shared/types'
import type { TranslationSession } from './TranslationSession'

type SessionMap = Partial<Record<DirectionId, TranslationSession | null>>

export class PttController {
  private sessions: SessionMap = {}
  private mode: 'continuous' | 'ptt' = 'continuous'
  private unsubscribe: (() => void) | null = null
  private hotkeys: Record<DirectionId, string> = { A: 'F1', B: 'F2' }

  start(): void {
    if (this.unsubscribe) return
    this.unsubscribe = window.api.onPttEvent((payload: PttEventPayload) => {
      this.handlePttEvent(payload)
    })
  }

  async stop(): Promise<void> {
    if (this.unsubscribe) {
      this.unsubscribe()
      this.unsubscribe = null
    }
    await window.api.unregisterPttHotkeys()
  }

  setMode(mode: 'continuous' | 'ptt'): void {
    if (this.mode === mode) return
    this.mode = mode
    this.applyMuteToAll()
  }

  async setHotkeys(
    hotkeys: Record<DirectionId, string>
  ): Promise<{ A: { ok: boolean; error?: string }; B: { ok: boolean; error?: string } }> {
    this.hotkeys = { ...hotkeys }
    await window.api.unregisterPttHotkeys()
    const a = await window.api.registerPttHotkey('A', hotkeys.A)
    const b = await window.api.registerPttHotkey('B', hotkeys.B)
    return { A: a, B: b }
  }

  attachSession(direction: DirectionId, session: TranslationSession | null): void {
    this.sessions[direction] = session ?? null
    if (!session) return
    if (direction === 'B') {
      session.setMuted(false)
      return
    }
    session.setMuted(this.mode === 'ptt')
  }

  detachSession(direction: DirectionId): void {
    this.sessions[direction] = null
  }

  private handlePttEvent(payload: PttEventPayload): void {
    if (this.mode !== 'ptt') return
    if (payload.direction !== 'A') return
    const session = this.sessions[payload.direction]
    if (!session) return
    session.setMuted(!payload.pressed)
  }

  private applyMuteToAll(): void {
    const a = this.sessions.A
    if (a) a.setMuted(this.mode === 'ptt')
    const b = this.sessions.B
    if (b) b.setMuted(false)
  }
}
