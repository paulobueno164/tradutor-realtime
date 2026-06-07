import { AUTO_DETECT_CODE } from './languages'

export type AudioInputProfile = 'near_field' | 'far_field'

export interface TranslationSessionSecretRequest {
  targetLanguage: string
  sourceLanguage: string
  inputProfile: AudioInputProfile
}

export function resolveTranscriptionLanguage(sourceLanguage: string): string | undefined {
  if (!sourceLanguage || sourceLanguage === AUTO_DETECT_CODE) return undefined
  return sourceLanguage
}

export function buildTranslationSessionBody(req: TranslationSessionSecretRequest): {
  session: {
    model: string
    audio: {
      input: {
        transcription: { model: string; language?: string }
        noise_reduction: { type: AudioInputProfile }
      }
      output: { language: string }
    }
  }
} {
  const transcriptionLanguage = resolveTranscriptionLanguage(req.sourceLanguage)
  return {
    session: {
      model: 'gpt-realtime-translate',
      audio: {
        input: {
          transcription: {
            model: 'gpt-realtime-whisper',
            ...(transcriptionLanguage ? { language: transcriptionLanguage } : {})
          },
          noise_reduction: { type: req.inputProfile }
        },
        output: { language: req.targetLanguage }
      }
    }
  }
}
