import { globalShortcut, BrowserWindow } from 'electron'
import type { DirectionId, PttEventPayload } from '@shared/types'

type Registered = {
  direction: DirectionId
  accelerator: string
  pressed: boolean
}

const registry = new Map<DirectionId, Registered>()
let mainWindow: BrowserWindow | null = null
let releaseTimers: Map<DirectionId, NodeJS.Timeout> = new Map()

const RELEASE_GUARD_MS = 180

export function setMainWindow(win: BrowserWindow | null): void {
  mainWindow = win
}

function emit(payload: PttEventPayload): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('ptt:event', payload)
  }
}

function clearReleaseTimer(direction: DirectionId): void {
  const t = releaseTimers.get(direction)
  if (t) {
    clearTimeout(t)
    releaseTimers.delete(direction)
  }
}

function scheduleRelease(direction: DirectionId): void {
  clearReleaseTimer(direction)
  const timer = setTimeout(() => {
    const entry = registry.get(direction)
    if (entry && entry.pressed) {
      entry.pressed = false
      emit({ direction, pressed: false })
    }
    releaseTimers.delete(direction)
  }, RELEASE_GUARD_MS)
  releaseTimers.set(direction, timer)
}

export function registerPttHotkey(
  direction: DirectionId,
  accelerator: string
): { ok: boolean; error?: string } {
  unregisterPttHotkey(direction)

  if (!accelerator || accelerator.trim() === '') {
    return { ok: false, error: 'Accelerator vazio' }
  }

  try {
    const ok = globalShortcut.register(accelerator, () => {
      const entry = registry.get(direction)
      if (!entry) return
      if (!entry.pressed) {
        entry.pressed = true
        emit({ direction, pressed: true })
      }
      scheduleRelease(direction)
    })
    if (!ok) {
      return { ok: false, error: `Não foi possível registrar atalho ${accelerator}` }
    }
    registry.set(direction, { direction, accelerator, pressed: false })
    return { ok: true }
  } catch (err) {
    return { ok: false, error: (err as Error).message }
  }
}

export function unregisterPttHotkey(direction: DirectionId): void {
  const entry = registry.get(direction)
  if (!entry) return
  try {
    globalShortcut.unregister(entry.accelerator)
  } catch {
    // ignore
  }
  clearReleaseTimer(direction)
  if (entry.pressed) {
    emit({ direction, pressed: false })
  }
  registry.delete(direction)
}

export function unregisterAll(): void {
  for (const direction of Array.from(registry.keys())) {
    unregisterPttHotkey(direction)
  }
  globalShortcut.unregisterAll()
}
