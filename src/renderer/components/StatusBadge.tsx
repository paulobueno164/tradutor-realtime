import type { SessionStatus } from '@shared/types'

interface StatusBadgeProps {
  status: SessionStatus
  error?: string | null
}

const LABEL: Record<SessionStatus, string> = {
  idle: 'Parado',
  connecting: 'Conectando...',
  active: 'Traduzindo',
  error: 'Erro'
}

function shortError(msg: string): string {
  const firstLine = msg.split(/\r?\n/)[0]
  return firstLine.length > 28 ? `${firstLine.slice(0, 28)}…` : firstLine
}

export function StatusBadge({ status, error }: StatusBadgeProps): JSX.Element {
  const baseLabel = LABEL[status]
  const label = status === 'error' && error ? `Erro: ${shortError(error)}` : baseLabel
  const tooltip = error
    ? `${baseLabel}\n${error}`
    : baseLabel === 'Traduzindo'
      ? 'Sessão WebRTC ativa. Veja DevTools (Ctrl+Shift+I) para diagnóstico detalhado.'
      : baseLabel

  return (
    <div className={`status-badge status-badge--${status}`} title={tooltip}>
      <span className="status-dot" />
      <span>{label}</span>
    </div>
  )
}
