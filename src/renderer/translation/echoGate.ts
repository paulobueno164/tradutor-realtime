/**
 * Lógica pura do "echo gate" usado pela Direção B (loopback de janela).
 *
 * Problema: quando o app reproduz a tradução no fone, o `getDisplayMedia`
 * (que captura áudio do sistema/janela) pode recapturar a própria tradução
 * e re-traduzi-la em loop infinito.
 *
 * Solução: enquanto o RMS da saída traduzida estiver acima de um patamar,
 * silenciamos a track de entrada do WebRTC (envia silêncio para o servidor).
 * Usamos histerese (HIGH/LOW) para evitar flapping e um hangover para cobrir
 * o tail/reverb do áudio reproduzido.
 */

export interface EchoGateState {
  active: boolean
  belowSince: number
}

export interface EchoGateThresholds {
  /** Nível normalizado (0..1) acima do qual o gate ativa imediatamente. */
  high: number
  /** Nível normalizado abaixo do qual o gate começa a contar para desativar. */
  low: number
  /** Tempo em ms que o nível precisa ficar abaixo de `low` para desativar. */
  hangoverMs: number
}

export const DEFAULT_ECHO_GATE_THRESHOLDS: EchoGateThresholds = {
  high: 0.035,
  low: 0.018,
  hangoverMs: 600
}

/** Gate mais conservador para loopback: só corta quando a tradução está bem audível. */
export const LOOPBACK_ECHO_GATE_THRESHOLDS: EchoGateThresholds = {
  high: 0.055,
  low: 0.028,
  hangoverMs: 900
}

export const INITIAL_ECHO_GATE_STATE: EchoGateState = {
  active: false,
  belowSince: 0
}

/**
 * Calcula o próximo estado do gate dado o nível atual e um timestamp monotônico.
 * Função pura: não toca em estado externo, devolve um novo `EchoGateState`.
 */
export function decideEchoGate(
  prev: EchoGateState,
  level: number,
  nowMs: number,
  thresholds: EchoGateThresholds = DEFAULT_ECHO_GATE_THRESHOLDS
): EchoGateState {
  if (level >= thresholds.high) {
    return { active: true, belowSince: 0 }
  }
  if (!prev.active) {
    return { active: false, belowSince: 0 }
  }
  if (level < thresholds.low) {
    const belowSince = prev.belowSince === 0 ? nowMs : prev.belowSince
    if (nowMs - belowSince >= thresholds.hangoverMs) {
      return { active: false, belowSince: 0 }
    }
    return { active: true, belowSince }
  }
  return { active: true, belowSince: 0 }
}
