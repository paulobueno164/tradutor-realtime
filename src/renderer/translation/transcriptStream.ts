/**
 * Gerenciamento de duas streams de transcript independentes (original e
 * traduzido) emitidas pelo modelo realtime.
 *
 * Não tentamos parear 1:1: em áudio contínuo o servidor emite
 * `output_transcript.completed` muito mais (ou menos) vezes que
 * `input_transcript.completed`, e quando estão em ritmos diferentes qualquer
 * tentativa de juntar "a linha source N com a linha translated N" produz
 * pareamento aleatório (o usuário vê texto descasado nas duas colunas).
 *
 * Aqui cada stream é totalmente independente: cresce em deltas, e cada
 * `completed` (ou flush por silêncio) congela uma `TranscriptEntry` no
 * histórico. A UI mostra duas colunas que rolam separadamente.
 */

export interface TranscriptEntry {
  id: number
  text: string
  ts: number
}

export interface TranscriptStreamState {
  pending: string
  entries: TranscriptEntry[]
  nextId: number
}

export const INITIAL_STREAM_STATE: TranscriptStreamState = {
  pending: '',
  entries: [],
  nextId: 1
}

export const MAX_ENTRIES = 50

export function appendDelta(
  state: TranscriptStreamState,
  delta: string
): TranscriptStreamState {
  return { ...state, pending: state.pending + delta }
}

export function commit(
  state: TranscriptStreamState,
  finalText: string | undefined,
  now: number,
  maxEntries: number = MAX_ENTRIES
): TranscriptStreamState {
  const text = (finalText ?? state.pending).trim()
  if (!text) {
    return { ...state, pending: '' }
  }
  const entry: TranscriptEntry = { id: state.nextId, text, ts: now }
  const entries =
    state.entries.length >= maxEntries
      ? [...state.entries.slice(state.entries.length - maxEntries + 1), entry]
      : [...state.entries, entry]
  return {
    pending: '',
    entries,
    nextId: state.nextId + 1
  }
}

export function clearStream(state: TranscriptStreamState): TranscriptStreamState {
  return { pending: '', entries: [], nextId: state.nextId }
}
