import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ECHO_GATE_THRESHOLDS,
  INITIAL_ECHO_GATE_STATE,
  decideEchoGate,
  type EchoGateState
} from '../src/renderer/translation/echoGate'

const { high, low, hangoverMs } = DEFAULT_ECHO_GATE_THRESHOLDS

function step(prev: EchoGateState, level: number, t: number): EchoGateState {
  return decideEchoGate(prev, level, t)
}

describe('decideEchoGate', () => {
  it('estado inicial: silêncio mantém gate desligado', () => {
    const next = step(INITIAL_ECHO_GATE_STATE, 0, 0)
    expect(next).toEqual({ active: false, belowSince: 0 })
  })

  it('ativa imediatamente quando o nível ultrapassa HIGH', () => {
    const next = step(INITIAL_ECHO_GATE_STATE, high + 0.01, 100)
    expect(next.active).toBe(true)
    expect(next.belowSince).toBe(0)
  })

  it('permanece ativo enquanto o nível fica na zona morta (entre LOW e HIGH)', () => {
    let s = step(INITIAL_ECHO_GATE_STATE, high + 0.02, 0)
    s = step(s, (low + high) / 2, 100)
    expect(s.active).toBe(true)
    expect(s.belowSince).toBe(0)
  })

  it('só desativa após hangover sustentado abaixo de LOW', () => {
    let s: EchoGateState = { active: true, belowSince: 0 }

    s = step(s, low - 0.001, 1000)
    expect(s.active).toBe(true)
    expect(s.belowSince).toBe(1000)

    s = step(s, low - 0.001, 1000 + hangoverMs - 1)
    expect(s.active).toBe(true)
    expect(s.belowSince).toBe(1000)

    s = step(s, low - 0.001, 1000 + hangoverMs)
    expect(s.active).toBe(false)
    expect(s.belowSince).toBe(0)
  })

  it('reseta hangover quando o nível volta acima de LOW', () => {
    let s: EchoGateState = { active: true, belowSince: 0 }
    s = step(s, low - 0.001, 1000)
    expect(s.belowSince).toBe(1000)

    s = step(s, (low + high) / 2, 1100)
    expect(s.active).toBe(true)
    expect(s.belowSince).toBe(0)
  })

  it('reseta hangover se o nível voltar a ultrapassar HIGH durante o decaimento', () => {
    let s: EchoGateState = { active: true, belowSince: 1000 }
    s = step(s, high + 0.05, 1200)
    expect(s).toEqual({ active: true, belowSince: 0 })
  })

  it('cenário real: tradução de ~2s gera ON contínuo e OFF após hangover', () => {
    let s: EchoGateState = INITIAL_ECHO_GATE_STATE
    let t = 0

    s = step(s, 0.01, t)
    expect(s.active).toBe(false)

    for (let i = 0; i < 60; i++) {
      t += 33
      s = step(s, 0.05 + Math.sin(i / 5) * 0.02, t)
    }
    expect(s.active).toBe(true)

    let offAt: number | null = null
    for (let i = 0; i < 80; i++) {
      t += 33
      s = step(s, 0.005, t)
      if (!s.active && offAt === null) offAt = t
    }
    expect(s.active).toBe(false)
    expect(offAt).not.toBeNull()
    expect(offAt! - (60 * 33)).toBeGreaterThanOrEqual(hangoverMs)
    expect(offAt! - (60 * 33)).toBeLessThan(hangoverMs + 100)
  })

  it('um pico isolado abaixo de HIGH não ativa o gate', () => {
    let s = INITIAL_ECHO_GATE_STATE
    s = step(s, (low + high) / 2, 0)
    expect(s.active).toBe(false)
    s = step(s, (low + high) / 2, 50)
    expect(s.active).toBe(false)
  })
})
