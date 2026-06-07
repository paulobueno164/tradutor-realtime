import { describe, expect, it } from 'vitest'
import {
  AUTO_DETECT_CODE
} from '../src/shared/languages'
import {
  buildTranslationSessionBody,
  resolveTranscriptionLanguage
} from '../src/shared/sessionConfig'

describe('sessionConfig', () => {
  it('resolveTranscriptionLanguage retorna undefined para auto', () => {
    expect(resolveTranscriptionLanguage(AUTO_DETECT_CODE)).toBeUndefined()
    expect(resolveTranscriptionLanguage('')).toBeUndefined()
  })

  it('resolveTranscriptionLanguage retorna código fixo quando escolhido', () => {
    expect(resolveTranscriptionLanguage('en')).toBe('en')
    expect(resolveTranscriptionLanguage('pt')).toBe('pt')
  })

  it('mic (near_field) sem idioma fixo: só whisper, sem language', () => {
    const body = buildTranslationSessionBody({
      targetLanguage: 'fr',
      sourceLanguage: AUTO_DETECT_CODE,
      inputProfile: 'near_field'
    })
    expect(body.session.audio.input.noise_reduction).toEqual({ type: 'near_field' })
    expect(body.session.audio.input.transcription).toEqual({
      model: 'gpt-realtime-whisper'
    })
    expect(body.session.audio.output).toEqual({ language: 'fr' })
  })

  it('loopback (far_field) com idioma de origem: inclui language na transcrição', () => {
    const body = buildTranslationSessionBody({
      targetLanguage: 'pt',
      sourceLanguage: 'en',
      inputProfile: 'far_field'
    })
    expect(body.session.audio.input.noise_reduction).toEqual({ type: 'far_field' })
    expect(body.session.audio.input.transcription).toEqual({
      model: 'gpt-realtime-whisper',
      language: 'en'
    })
  })
})
