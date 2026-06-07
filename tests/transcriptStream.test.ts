import { describe, expect, it } from 'vitest'
import {
  INITIAL_STREAM_STATE,
  MAX_ENTRIES,
  appendDelta,
  clearStream,
  commit
} from '../src/renderer/translation/transcriptStream'

describe('transcriptStream', () => {
  it('appendDelta acumula em pending sem mexer nas entries', () => {
    let s = INITIAL_STREAM_STATE
    s = appendDelta(s, 'olá ')
    s = appendDelta(s, 'mundo')
    expect(s.pending).toBe('olá mundo')
    expect(s.entries).toEqual([])
    expect(s.nextId).toBe(1)
  })

  it('commit usa o pending quando finalText é undefined', () => {
    let s = INITIAL_STREAM_STATE
    s = appendDelta(s, 'frase um')
    s = commit(s, undefined, 1000)
    expect(s.pending).toBe('')
    expect(s.entries).toHaveLength(1)
    expect(s.entries[0]).toMatchObject({ id: 1, text: 'frase um', ts: 1000 })
    expect(s.nextId).toBe(2)
  })

  it('commit prefere o transcript final do servidor quando fornecido', () => {
    let s = INITIAL_STREAM_STATE
    s = appendDelta(s, 'parcial')
    s = commit(s, 'parcial completo', 500)
    expect(s.entries[0].text).toBe('parcial completo')
  })

  it('commit sem texto apenas limpa o pending sem criar entry', () => {
    let s = INITIAL_STREAM_STATE
    s = appendDelta(s, '   ')
    s = commit(s, undefined, 0)
    expect(s.entries).toHaveLength(0)
    expect(s.pending).toBe('')
  })

  it('clearStream zera entries e pending mas preserva nextId', () => {
    let s = INITIAL_STREAM_STATE
    s = commit(appendDelta(s, 'a'), undefined, 1)
    s = commit(appendDelta(s, 'b'), undefined, 2)
    expect(s.nextId).toBe(3)
    const cleared = clearStream(s)
    expect(cleared.entries).toEqual([])
    expect(cleared.pending).toBe('')
    expect(cleared.nextId).toBe(3)
  })

  it('descarta entries antigas ao chegar em MAX_ENTRIES', () => {
    let s = INITIAL_STREAM_STATE
    for (let i = 0; i < MAX_ENTRIES + 10; i++) {
      s = commit(appendDelta(s, `linha ${i}`), undefined, i)
    }
    expect(s.entries).toHaveLength(MAX_ENTRIES)
    expect(s.entries[0].text).toBe('linha 10')
    expect(s.entries.at(-1)?.text).toBe(`linha ${MAX_ENTRIES + 9}`)
  })

  it('reproduz o cenário do bug (output > input completed) sem cruzar fluxos', () => {
    // Simula a sequência exata do print:
    //   1. source deltas: "estudos da Fundação Dorina Nowill para cegos."
    //   2. translated deltas: "É uma"
    //   3. mais source deltas: " Nome do livro O Nome do Vento."
    //   4. translated completed: "É uma" (output mais rápido que input)
    //   5. translated deltas: "história"
    //   6. mais source deltas: " Autor Patrick"
    //   7. translated completed: "história de Patrick Rothfuss."
    //   ... etc.
    // Bug antigo: cada translated.completed limpava o sourceBuf inteiro e
    // descartava o pareamento. Aqui validamos que cada stream evolui sozinho.

    let source = INITIAL_STREAM_STATE
    let translated = INITIAL_STREAM_STATE
    let t = 0
    const tick = (): number => (t += 100)

    source = appendDelta(source, 'estudos da Fundação Dorina Nowill para cegos.')
    translated = appendDelta(translated, 'É uma')
    source = appendDelta(source, ' Nome do livro O Nome do Vento.')

    translated = commit(translated, 'É uma', tick())
    translated = appendDelta(translated, ' história')

    source = appendDelta(source, ' Autor Patrick')
    translated = commit(translated, 'história de Patrick Rothfuss.', tick())

    source = appendDelta(source, ' Rothfuss')
    translated = appendDelta(translated, 'Em tons amarelados,')
    translated = commit(translated, 'Em tons amarelados,', tick())
    translated = commit(appendDelta(translated, 'na parte inferior,'), undefined, tick())
    translated = commit(
      appendDelta(translated, 'um rapaz de costas segura um cajado,'),
      undefined,
      tick()
    )

    source = commit(
      source,
      'estudos da Fundação Dorina Nowill para cegos. Nome do livro O Nome do Vento. Autor Patrick Rothfuss',
      tick()
    )

    expect(source.entries).toHaveLength(1)
    expect(source.entries[0].text).toBe(
      'estudos da Fundação Dorina Nowill para cegos. Nome do livro O Nome do Vento. Autor Patrick Rothfuss'
    )

    expect(translated.entries.map(e => e.text)).toEqual([
      'É uma',
      'história de Patrick Rothfuss.',
      'Em tons amarelados,',
      'na parte inferior,',
      'um rapaz de costas segura um cajado,'
    ])

    // Garantia central: nenhum pedaço do source vazou para o translated
    // (e vice-versa). Em todas as entries os textos pertencem a uma única
    // língua/coluna.
    const allTranslated = translated.entries.map(e => e.text).join(' ')
    expect(allTranslated).not.toContain('Fundação Dorina')
    expect(source.entries[0].text).not.toContain('É uma')
  })

  it('IDs são únicos e monotonicamente crescentes mesmo sob commits intercalados', () => {
    let s = INITIAL_STREAM_STATE
    s = commit(appendDelta(s, 'a'), undefined, 1)
    s = commit(appendDelta(s, 'b'), undefined, 2)
    s = commit(appendDelta(s, 'c'), undefined, 3)
    const ids = s.entries.map(e => e.id)
    expect(ids).toEqual([1, 2, 3])
    expect(new Set(ids).size).toBe(ids.length)
  })
})
