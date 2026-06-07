import { useEffect, useRef } from 'react'

interface AudioMeterProps {
  level: number
  label?: string
  bars?: number
}

export function AudioMeter({ level, label, bars = 18 }: AudioMeterProps): JSX.Element {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--level', String(Math.max(0, Math.min(1, level))))
  }, [level])

  const cells = Array.from({ length: bars }, (_, i) => i)

  return (
    <div className="vu-meter" ref={ref} aria-label={label}>
      {cells.map(i => {
        const threshold = (i + 1) / bars
        return (
          <span
            key={i}
            className={`vu-bar ${level >= threshold ? 'vu-bar--on' : ''} ${
              threshold > 0.8 ? 'vu-bar--hot' : threshold > 0.55 ? 'vu-bar--warn' : ''
            }`}
          />
        )
      })}
    </div>
  )
}
