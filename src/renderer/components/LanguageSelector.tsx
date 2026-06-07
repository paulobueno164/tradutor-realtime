import { useEffect, useMemo, useRef, useState } from 'react'
import { LANGUAGES, type Language, labelOf } from '@shared/languages'

interface LanguageSelectorProps {
  value: string
  onChange: (code: string) => void
  mode: 'input' | 'output'
  disabled?: boolean
  label?: string
}

export function LanguageSelector({
  value,
  onChange,
  mode,
  disabled,
  label
}: LanguageSelectorProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrapRef = useRef<HTMLDivElement>(null)

  const available: Language[] = useMemo(() => {
    if (mode === 'output') {
      return LANGUAGES.filter(l => l.supportedAsOutput)
    }
    return LANGUAGES
  }, [mode])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return available
    return available.filter(l =>
      `${l.labelPt} ${l.labelEn} ${l.code}`.toLowerCase().includes(q)
    )
  }, [available, query])

  useEffect(() => {
    const onDoc = (e: MouseEvent): void => {
      if (!wrapRef.current) return
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const currentLabel = labelOf(value)

  return (
    <div className="lang-select" ref={wrapRef}>
      {label && <div className="field-label">{label}</div>}
      <button
        type="button"
        className="lang-select__trigger"
        onClick={() => !disabled && setOpen(o => !o)}
        disabled={disabled}
      >
        <span>{currentLabel}</span>
        <span className="chev">▾</span>
      </button>
      {open && (
        <div className="lang-select__panel">
          <input
            autoFocus
            placeholder="Buscar idioma..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="lang-select__search"
          />
          <div className="lang-select__list">
            {filtered.length === 0 && (
              <div className="lang-select__empty">Nenhum resultado</div>
            )}
            {filtered.map(l => (
              <button
                key={l.code}
                type="button"
                className={`lang-select__item ${l.code === value ? 'is-active' : ''}`}
                onClick={() => {
                  onChange(l.code)
                  setOpen(false)
                  setQuery('')
                }}
              >
                <span>{l.labelPt}</span>
                <span className="lang-select__code">{l.code}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
