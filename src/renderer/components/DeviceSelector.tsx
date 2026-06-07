import type { AudioDevice, DeviceKind } from '@renderer/translation/DeviceManager'

interface DeviceSelectorProps {
  devices: AudioDevice[]
  kind: DeviceKind
  value: string | null
  onChange: (deviceId: string) => void
  label?: string
  hint?: string
  highlightTag?: AudioDevice['virtualTag']
  disabled?: boolean
  onlyVirtual?: boolean
  emptyMessage?: string
}

export function DeviceSelector({
  devices,
  kind,
  value,
  onChange,
  label,
  hint,
  highlightTag,
  disabled,
  onlyVirtual,
  emptyMessage
}: DeviceSelectorProps): JSX.Element {
  const filtered = devices
    .filter(d => d.kind === kind)
    .filter(d => (onlyVirtual ? d.isVirtual : true))

  const hasOptions = filtered.length > 0

  return (
    <div className="dev-select">
      {label && <div className="field-label">{label}</div>}
      {!hasOptions ? (
        <div className="dev-select__empty">
          {emptyMessage ?? 'Nenhum dispositivo encontrado.'}
        </div>
      ) : (
        <select
          value={value ?? ''}
          onChange={e => onChange(e.target.value)}
          disabled={disabled}
          className="dev-select__control"
        >
          <option value="" disabled>
            Selecione um dispositivo...
          </option>
          {filtered.map(d => {
            const isRecommended = highlightTag && d.virtualTag === highlightTag
            const prefix = isRecommended ? '⭐ ' : d.isVirtual ? '🔌 ' : ''
            return (
              <option key={d.deviceId} value={d.deviceId}>
                {prefix}
                {d.label}
              </option>
            )
          })}
        </select>
      )}
      {hint && <div className="dev-select__hint">{hint}</div>}
    </div>
  )
}
