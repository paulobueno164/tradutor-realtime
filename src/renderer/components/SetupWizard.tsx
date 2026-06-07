import { useState } from 'react'
import type { VbCableStatus } from '@renderer/translation/DeviceManager'

interface SetupWizardProps {
  vbCable: VbCableStatus
  hasApiKey: boolean
  onSaveApiKey: (key: string) => Promise<void>
  onRefreshDevices: () => Promise<void>
  onClose: () => void
}

type Step = 'apikey' | 'vbcable' | 'windows-routing' | 'ducking'

const VB_CABLE_URL = 'https://vb-audio.com/Cable/'
const VB_CABLE_AB_URL = 'https://shop.vb-audio.com/en/win-apps/12-vb-cable-a-b.html'

export function SetupWizard({
  vbCable,
  hasApiKey,
  onSaveApiKey,
  onRefreshDevices,
  onClose
}: SetupWizardProps): JSX.Element {
  const initialStep: Step = !hasApiKey
    ? 'apikey'
    : vbCable.cablePairsCount === 0
      ? 'vbcable'
      : 'windows-routing'
  const [step, setStep] = useState<Step>(initialStep)
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [panelError, setPanelError] = useState<string | null>(null)

  const open = (url: string) => () => void window.api.openExternal(url)
  const openPanel = (target: 'volume-mixer' | 'sound-control-panel') => async () => {
    setPanelError(null)
    const res = await window.api.openSystemPanel(target)
    if (!res.ok) setPanelError(res.error ?? 'Não foi possível abrir o painel.')
  }

  return (
    <div className="modal-overlay">
      <div className="modal modal--wizard">
        <header className="modal__header">
          <h2>Bem-vindo ao Tradutor Realtime</h2>
          <button type="button" className="modal__close" onClick={onClose}>
            ✕
          </button>
        </header>

        <nav className="wizard-steps">
          <button
            type="button"
            className={`wizard-steps__item ${step === 'apikey' ? 'is-active' : ''} ${hasApiKey ? 'is-done' : ''}`}
            onClick={() => setStep('apikey')}
          >
            1. Chave de API
          </button>
          <button
            type="button"
            className={`wizard-steps__item ${step === 'vbcable' ? 'is-active' : ''} ${vbCable.cablePairsCount >= 1 ? 'is-done' : ''}`}
            onClick={() => setStep('vbcable')}
          >
            2. Cabos virtuais
          </button>
          <button
            type="button"
            className={`wizard-steps__item ${step === 'windows-routing' ? 'is-active' : ''}`}
            onClick={() => setStep('windows-routing')}
          >
            3. Roteamento Windows
          </button>
          <button
            type="button"
            className={`wizard-steps__item ${step === 'ducking' ? 'is-active' : ''}`}
            onClick={() => setStep('ducking')}
          >
            4. Sem cortes (opcional)
          </button>
        </nav>

        <div className="modal__body">
          {step === 'apikey' && (
            <div>
              <h3>Sua chave da OpenAI</h3>
              <p>
                Esta aplicação usa a API da OpenAI para fazer a tradução em tempo real. Você
                precisa de uma chave de API válida com créditos. A chave é armazenada criptografada
                localmente (Electron <code>safeStorage</code>) e nunca sai da sua máquina, exceto
                para autenticar requisições à OpenAI.
              </p>
              <p>
                Custo aproximado: <strong>US$ 0,034 por minuto</strong> por sessão. Numa chamada
                bidirecional, duas sessões rodam em paralelo (~US$ 4/hora cada).
              </p>
              <p>
                <button type="button" className="btn btn--link" onClick={open('https://platform.openai.com/api-keys')}>
                  Abrir página de criação de chaves →
                </button>
              </p>
              <label className="field">
                <span className="field-label">Chave da OpenAI</span>
                <input
                  type="password"
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  autoComplete="off"
                  className="field__input"
                />
              </label>
              {saveError && <div className="alert alert--error">{saveError}</div>}
              {hasApiKey && (
                <div className="alert alert--success">Já há uma chave salva. Você pode substituí-la digitando uma nova.</div>
              )}
              <div className="modal__actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={saving || !apiKey.trim()}
                  onClick={async () => {
                    setSaving(true)
                    setSaveError(null)
                    try {
                      await onSaveApiKey(apiKey.trim())
                      setApiKey('')
                      setStep('vbcable')
                    } catch (err) {
                      setSaveError((err as Error).message)
                    } finally {
                      setSaving(false)
                    }
                  }}
                >
                  {saving ? 'Salvando...' : 'Salvar e avançar'}
                </button>
                {hasApiKey && (
                  <button type="button" className="btn btn--ghost" onClick={() => setStep('vbcable')}>
                    Manter chave atual
                  </button>
                )}
              </div>
            </div>
          )}

          {step === 'vbcable' && (
            <div>
              <h3>Cabo de áudio virtual</h3>
              <p>
                Você precisa de <strong>pelo menos 1 cabo virtual</strong> para que o app de
                chamada receba sua voz já traduzida. <strong>1 cabo</strong> já é suficiente
                para começar; um <strong>2º cabo</strong> é opcional e melhora a Direção B
                (intercepta o áudio do outro lado sem tocar nos seus fones).
              </p>
              <div className="config-grid">
                <div className="config-card">
                  <strong>Cabo 1 (obrigatório) — sua voz traduzida → app de chamada</strong>
                  <span>
                    A Direção A injeta a tradução do seu microfone neste cabo. O app de chamada
                    usa o lado <code>Output</code> deste cabo como microfone.
                  </span>
                </div>
                <div className="config-card">
                  <strong>Cabo 2 (opcional) — áudio da chamada → tradução nos fones</strong>
                  <span>
                    Quando existe, a Direção B captura o áudio diretamente deste cabo —
                    silencia o original perfeitamente. Sem ele, a Direção B usa captura por
                    janela (com tentativa de silenciamento automático no Chrome).
                  </span>
                </div>
              </div>

              <p style={{ marginTop: 10 }}>
                Como instalar:
              </p>
              <ol className="wizard-list">
                <li>
                  <button type="button" className="btn btn--link" onClick={open(VB_CABLE_URL)}>
                    Baixar VB-CABLE clássico (donationware) →
                  </button>
                  {' '}— instala 1 cabo grátis.
                </li>
                <li>
                  Para ter 2 cabos:{' '}
                  <button type="button" className="btn btn--link" onClick={open(VB_CABLE_AB_URL)}>
                    VB-CABLE A+B (pago US$ ~10) →
                  </button>
                  {' '}ou instale duas cópias separadas do clássico.
                </li>
                <li>Reinicie o Windows após cada instalação.</li>
                <li>Volte ao Tradutor Realtime e clique em "Verificar novamente".</li>
              </ol>

              <div className="vbcable-status">
                <h4>Status detectado</h4>
                <ul className="check-list">
                  <li className={vbCable.cablePairsCount >= 1 ? 'is-ok' : 'is-missing'}>
                    {vbCable.cablePairsCount >= 1 ? '✓' : '✗'} Cabo 1 detectado (obrigatório para Direção A)
                  </li>
                  <li className={vbCable.cablePairsCount >= 2 ? 'is-ok' : 'is-missing'}>
                    {vbCable.cablePairsCount >= 2 ? '✓' : '○'} Cabo 2 detectado (opcional, melhora Direção B)
                  </li>
                </ul>
                {vbCable.cablePairsCount >= 2 ? (
                  <div className="alert alert--success" style={{ marginTop: 10 }}>
                    Dois cabos detectados ({vbCable.cablePairsCount} pares). Modo ideal.
                  </div>
                ) : vbCable.cablePairsCount === 1 ? (
                  <div className="alert alert--info" style={{ marginTop: 10 }}>
                    1 cabo encontrado. Tudo funciona — a Direção B usa o modo fallback por captura de janela.
                  </div>
                ) : (
                  <div className="alert alert--error" style={{ marginTop: 10 }}>
                    Nenhum cabo encontrado. Instale ao menos o cabo clássico para continuar.
                  </div>
                )}
              </div>

              <div className="modal__actions">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => void onRefreshDevices()}
                >
                  Verificar novamente
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={vbCable.cablePairsCount === 0}
                  onClick={() => setStep('windows-routing')}
                >
                  Avançar
                </button>
              </div>
            </div>
          )}

          {step === 'windows-routing' && (
            <div>
              <h3>Configurar o app de chamada</h3>
              <p>
                A <strong>Direção A</strong> (sua voz traduzida) usa o cabo virtual.
                A <strong>Direção B</strong> (áudio do outro lado traduzido) captura
                diretamente a <strong>janela do app de chamada</strong>.
              </p>
              <ol className="wizard-list">
                <li>
                  No app de chamada (Meet, Zoom, Teams, Discord), em <strong>microfone</strong>,
                  selecione o <code>Output</code> do cabo (ex: <code>CABLE Output</code>). É
                  por aí que sua voz traduzida sai para o outro lado.
                </li>
                <li>Inicie a chamada normalmente.</li>
                <li>
                  No Tradutor, na <strong>Direção B</strong>, clique em "Selecionar janela do
                  app de chamada" e escolha a janela onde a chamada está acontecendo.
                </li>
                <li>
                  Marque <strong>"Compartilhar áudio"</strong> quando o picker pedir (caso
                  apareça). Clique em <strong>Iniciar tradução</strong>.
                </li>
              </ol>

              <div className="config-grid">
                <div className="config-card">
                  <strong>Mic do app de chamada:</strong>
                  <code>CABLE Output</code>
                  <span>Recebe sua voz já traduzida pela Direção A.</span>
                </div>
                <div className="config-card">
                  <strong>Captura da Direção B:</strong>
                  <code>Janela do app de chamada</code>
                  <span>Selecionada pelo botão na Direção B no momento do uso.</span>
                </div>
              </div>

              <div className="alert alert--info">
                <strong>Silenciamento automático:</strong> em chamadas no <strong>Chrome / Edge</strong>{' '}
                (Meet, Whereby, Slack web), o Tradutor pede ao navegador para silenciar o áudio
                original enquanto captura — você só ouve a tradução. Em{' '}
                <strong>apps nativos</strong> (Zoom desktop, Teams desktop, Discord), o
                silenciamento não funciona; nesse caso abaixe o volume do app de chamada no
                Volume Mixer. A UI da Direção B mostra qual estado está ativo.
              </div>

              {panelError && <div className="alert alert--error">{panelError}</div>}

              <div className="modal__actions">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={openPanel('volume-mixer')}
                >
                  Abrir Volume Mixer
                </button>
                <button type="button" className="btn btn--primary" onClick={() => setStep('ducking')}>
                  Avançar
                </button>
                <button type="button" className="btn btn--ghost" onClick={onClose}>
                  Concluir agora
                </button>
              </div>
            </div>
          )}

          {step === 'ducking' && (
            <div>
              <h3>Tradução sem cortes (opcional, recomendado)</h3>
              <p>
                Por padrão, o Windows <strong>abaixa o volume</strong> dos outros sons quando
                detecta atividade de comunicação (você falando ao microfone). Isso causa cortes
                na tradução que você está ouvindo. Para desativar:
              </p>
              <ol className="wizard-list">
                <li>
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={openPanel('sound-control-panel')}
                  >
                    Abrir Painel de Som (mmsys.cpl)
                  </button>
                </li>
                <li>
                  Vá até a aba <strong>Comunicações</strong>.
                </li>
                <li>
                  Marque a opção <strong>"Não fazer nada"</strong> e clique em OK.
                </li>
              </ol>

              <div className="alert alert--info">
                Adicionalmente, o Tradutor evita sugerir saídas marcadas como{' '}
                <code>Communications - ...</code> — essas costumam disparar o mesmo ducking
                mesmo com a opção acima. Se a Direção B estiver tocando num device dessas,
                ele é trocado automaticamente pelo equivalente "normal".
              </div>

              {panelError && <div className="alert alert--error">{panelError}</div>}

              <div className="modal__actions">
                <button type="button" className="btn btn--primary" onClick={onClose}>
                  Concluir e abrir o Tradutor
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
