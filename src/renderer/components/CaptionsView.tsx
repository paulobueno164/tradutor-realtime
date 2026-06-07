import { useEffect, useRef } from 'react'
import type { TranscriptEntry } from '@renderer/translation/transcriptStream'

interface CaptionsViewProps {
  sourceEntries: TranscriptEntry[]
  translatedEntries: TranscriptEntry[]
  liveSource: string
  liveTranslated: string
  sourceLabel: string
  translatedLabel: string
}

function formatTs(ts: number): string {
  const d = new Date(ts)
  const hh = d.getHours().toString().padStart(2, '0')
  const mm = d.getMinutes().toString().padStart(2, '0')
  const ss = d.getSeconds().toString().padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

function useAutoScroll(deps: React.DependencyList): React.RefObject<HTMLDivElement> {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.scrollTop = el.scrollHeight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

function CaptionColumn({
  label,
  entries,
  live,
  kind
}: {
  label: string
  entries: TranscriptEntry[]
  live: string
  kind: 'source' | 'translated'
}): JSX.Element {
  const ref = useAutoScroll([entries, live])
  const isEmpty = entries.length === 0 && !live

  return (
    <div className={`captions__column captions__column--${kind}`}>
      <div className="captions__head">{label}</div>
      <div ref={ref} className="captions__column-list">
        {entries.map(e => (
          <div key={e.id} className="captions__line">
            <span className="captions__ts">{formatTs(e.ts)}</span>
            <span className="captions__text">{e.text}</span>
          </div>
        ))}
        {live && (
          <div className="captions__line captions__line--live">
            <span className="captions__ts captions__ts--live">●</span>
            <span className="captions__text">{live}</span>
          </div>
        )}
        {isEmpty && <div className="captions__empty">Aguardando áudio...</div>}
      </div>
    </div>
  )
}

export function CaptionsView({
  sourceEntries,
  translatedEntries,
  liveSource,
  liveTranslated,
  sourceLabel,
  translatedLabel
}: CaptionsViewProps): JSX.Element {
  return (
    <div className="captions">
      <CaptionColumn
        label={sourceLabel}
        entries={sourceEntries}
        live={liveSource}
        kind="source"
      />
      <CaptionColumn
        label={translatedLabel}
        entries={translatedEntries}
        live={liveTranslated}
        kind="translated"
      />
    </div>
  )
}
