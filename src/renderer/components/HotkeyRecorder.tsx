import { useEffect, useRef, useState } from 'react'

interface HotkeyRecorderProps {
  value: string
  onChange: (accelerator: string) => void
  label?: string
}

const SPECIAL_KEY_MAP: Record<string, string> = {
  ' ': 'Space',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  Escape: 'Esc',
  Enter: 'Return'
}

function keyEventToAccelerator(e: KeyboardEvent): string | null {
  const parts: string[] = []
  if (e.ctrlKey) parts.push('CommandOrControl')
  if (e.altKey) parts.push('Alt')
  if (e.shiftKey) parts.push('Shift')
  if (e.metaKey) parts.push('Super')

  let key = e.key
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(key)) return null
  if (SPECIAL_KEY_MAP[key]) key = SPECIAL_KEY_MAP[key]
  else if (key.length === 1) key = key.toUpperCase()

  parts.push(key)
  return parts.join('+')
}

export function HotkeyRecorder({ value, onChange, label }: HotkeyRecorderProps): JSX.Element {
  const [recording, setRecording] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!recording) return
    const onKey = (e: KeyboardEvent): void => {
      e.preventDefault()
      e.stopPropagation()
      const acc = keyEventToAccelerator(e)
      if (acc) {
        onChange(acc)
        setRecording(false)
      }
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true } as EventListenerOptions)
  }, [recording, onChange])

  return (
    <div className="hotkey-rec">
      {label && <div className="field-label">{label}</div>}
      <button
        ref={btnRef}
        type="button"
        className={`hotkey-rec__btn ${recording ? 'is-recording' : ''}`}
        onClick={() => setRecording(r => !r)}
      >
        {recording ? 'Pressione uma tecla...' : value || 'Definir'}
      </button>
    </div>
  )
}
