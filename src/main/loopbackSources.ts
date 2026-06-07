import { BrowserWindow, desktopCapturer, nativeImage } from 'electron'
import type { LoopbackSource } from '@shared/types'

let selectedSourceId: string | null = null

export function getSelectedSourceId(): string | null {
  return selectedSourceId
}

export function selectLoopbackSource(id: string): void {
  selectedSourceId = typeof id === 'string' && id.length > 0 ? id : null
}

export function clearLoopbackSource(): void {
  selectedSourceId = null
}

function isLikelyOwnWindow(sourceName: string, ownTitles: string[]): boolean {
  return ownTitles.some(title => title.length > 0 && sourceName === title)
}

export async function listLoopbackSources(): Promise<LoopbackSource[]> {
  const ownTitles = BrowserWindow.getAllWindows().map(w => w.getTitle())

  const sources = await desktopCapturer.getSources({
    types: ['window', 'screen'],
    thumbnailSize: { width: 320, height: 180 },
    fetchWindowIcons: true
  })

  const mapped: LoopbackSource[] = sources.map(s => {
    const kind: LoopbackSource['kind'] = s.id.startsWith('screen:') ? 'screen' : 'window'
    const thumb = s.thumbnail && !s.thumbnail.isEmpty() ? s.thumbnail : nativeImage.createEmpty()
    const icon = s.appIcon && !s.appIcon.isEmpty() ? s.appIcon : null
    return {
      id: s.id,
      name: s.name,
      kind,
      thumbnailDataUrl: thumb.toDataURL(),
      appIconDataUrl: icon ? icon.toDataURL() : undefined,
      isOwnWindow: kind === 'window' && isLikelyOwnWindow(s.name, ownTitles)
    }
  })

  return mapped.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'window' ? -1 : 1
    if (a.isOwnWindow !== b.isOwnWindow) return a.isOwnWindow ? 1 : -1
    return a.name.localeCompare(b.name)
  })
}

export async function resolveSelectedSource(): Promise<Electron.DesktopCapturerSource | null> {
  if (!selectedSourceId) return null
  const sources = await desktopCapturer.getSources({ types: ['window', 'screen'] })
  return sources.find(s => s.id === selectedSourceId) ?? null
}
