import { useCallback, useEffect, useMemo, useState } from 'react'
import type { LoopbackSource } from '@shared/types'

interface SourcePickerModalProps {
  open: boolean
  onClose: () => void
  onSelect: (source: LoopbackSource) => void
}

export function SourcePickerModal({
  open,
  onClose,
  onSelect
}: SourcePickerModalProps): JSX.Element | null {
  const [sources, setSources] = useState<LoopbackSource[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await window.api.listLoopbackSources()
      setSources(list)
    } catch (err) {
      setError((err as Error).message || 'Falha ao listar fontes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) void refresh()
  }, [open, refresh])

  const filtered = useMemo(() => {
    const f = filter.trim().toLowerCase()
    if (!f) return sources
    return sources.filter(s => s.name.toLowerCase().includes(f))
  }, [sources, filter])

  const windowSources = useMemo(() => filtered.filter(s => s.kind === 'window'), [filtered])
  const screenSources = useMemo(() => filtered.filter(s => s.kind === 'screen'), [filtered])

  if (!open) return null

  const handlePick = (s: LoopbackSource): void => {
    if (s.isOwnWindow) return
    onSelect(s)
  }

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div
        className="src-picker"
        onMouseDown={e => e.stopPropagation()}
        role="dialog"
        aria-label="Selecionar fonte de áudio"
      >
        <header className="src-picker__header">
          <div>
            <h2>Selecionar janela do app de chamada</h2>
            <p className="muted">
              Escolha a janela do <strong>Teams / Zoom / Discord / Meet</strong> de onde vem o áudio
              da pessoa. Evite escolher a janela do próprio Tradutor ou a tela inteira.
            </p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </header>

        <div className="src-picker__toolbar">
          <input
            type="search"
            value={filter}
            onChange={e => setFilter(e.target.value)}
            placeholder="Filtrar por nome..."
            className="field__input"
          />
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => void refresh()}
            disabled={loading}
          >
            {loading ? 'Atualizando...' : '↻ Atualizar'}
          </button>
        </div>

        {error && <div className="alert alert--error">{error}</div>}

        {loading && sources.length === 0 ? (
          <div className="src-picker__loading">Carregando lista de janelas...</div>
        ) : (
          <div className="src-picker__body">
            <section>
              <h3 className="src-picker__section-title">Janelas abertas</h3>
              {windowSources.length === 0 ? (
                <p className="muted">Nenhuma janela encontrada com esse filtro.</p>
              ) : (
                <div className="src-picker__grid">
                  {windowSources.map(s => (
                    <SourceCard key={s.id} source={s} onPick={handlePick} />
                  ))}
                </div>
              )}
            </section>

            {screenSources.length > 0 && (
              <section>
                <h3 className="src-picker__section-title">
                  Tela inteira <span className="muted">(NÃO recomendado — captura tudo)</span>
                </h3>
                <div className="src-picker__grid">
                  {screenSources.map(s => (
                    <SourceCard key={s.id} source={s} onPick={handlePick} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

interface SourceCardProps {
  source: LoopbackSource
  onPick: (s: LoopbackSource) => void
}

function SourceCard({ source, onPick }: SourceCardProps): JSX.Element {
  const disabled = source.isOwnWindow
  return (
    <button
      type="button"
      className={`src-picker__card ${disabled ? 'is-disabled' : ''}`}
      disabled={disabled}
      onClick={() => onPick(source)}
      title={disabled ? 'Esta é a janela do próprio Tradutor' : source.name}
    >
      <div className="src-picker__thumb">
        {source.thumbnailDataUrl ? (
          <img src={source.thumbnailDataUrl} alt="" />
        ) : (
          <div className="src-picker__thumb-empty">sem preview</div>
        )}
        {disabled && <span className="src-picker__badge">Tradutor</span>}
        {source.kind === 'screen' && !disabled && (
          <span className="src-picker__badge src-picker__badge--warn">Tela inteira</span>
        )}
      </div>
      <div className="src-picker__meta">
        {source.appIconDataUrl && (
          <img src={source.appIconDataUrl} alt="" className="src-picker__icon" />
        )}
        <span className="src-picker__name">{source.name}</span>
      </div>
    </button>
  )
}
