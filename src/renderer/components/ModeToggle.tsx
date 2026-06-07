import type { Mode } from '@shared/types'

interface ModeToggleProps {
  mode: Mode
  onChange: (mode: Mode) => void
  disabled?: boolean
}

export function ModeToggle({ mode, onChange, disabled }: ModeToggleProps): JSX.Element {
  return (
    <div
      className="mode-toggle"
      role="group"
      aria-label="Modo da Direção A (eu falo)"
      title="Como sua voz é capturada (Direção A). A Direção B sempre captura automaticamente."
    >
      <button
        type="button"
        className={`mode-toggle__btn ${mode === 'continuous' ? 'is-active' : ''}`}
        onClick={() => onChange('continuous')}
        disabled={disabled}
        title="A sua voz é capturada continuamente (Direção A)."
      >
        A: Contínuo
      </button>
      <button
        type="button"
        className={`mode-toggle__btn ${mode === 'ptt' ? 'is-active' : ''}`}
        onClick={() => onChange('ptt')}
        disabled={disabled}
        title="Segure a hotkey para falar (Direção A)."
      >
        A: Push-to-talk
      </button>
    </div>
  )
}
