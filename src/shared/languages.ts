export interface Language {
  code: string
  labelPt: string
  labelEn: string
  supportedAsOutput: boolean
}

export const AUTO_DETECT_CODE = 'auto'

export const LANGUAGES: Language[] = [
  { code: AUTO_DETECT_CODE, labelPt: 'Auto-detectar', labelEn: 'Auto-detect', supportedAsOutput: false },
  { code: 'af', labelPt: 'Africâner', labelEn: 'Afrikaans', supportedAsOutput: false },
  { code: 'sq', labelPt: 'Albanês', labelEn: 'Albanian', supportedAsOutput: false },
  { code: 'ar', labelPt: 'Árabe', labelEn: 'Arabic', supportedAsOutput: false },
  { code: 'hy', labelPt: 'Armênio', labelEn: 'Armenian', supportedAsOutput: false },
  { code: 'az', labelPt: 'Azerbaijano', labelEn: 'Azerbaijani', supportedAsOutput: false },
  { code: 'eu', labelPt: 'Basco', labelEn: 'Basque', supportedAsOutput: false },
  { code: 'be', labelPt: 'Bielorrusso', labelEn: 'Belarusian', supportedAsOutput: false },
  { code: 'bn', labelPt: 'Bengali', labelEn: 'Bengali', supportedAsOutput: false },
  { code: 'bs', labelPt: 'Bósnio', labelEn: 'Bosnian', supportedAsOutput: false },
  { code: 'bg', labelPt: 'Búlgaro', labelEn: 'Bulgarian', supportedAsOutput: false },
  { code: 'my', labelPt: 'Birmanês', labelEn: 'Burmese', supportedAsOutput: false },
  { code: 'ca', labelPt: 'Catalão', labelEn: 'Catalan', supportedAsOutput: false },
  { code: 'zh', labelPt: 'Chinês', labelEn: 'Chinese', supportedAsOutput: true },
  { code: 'hr', labelPt: 'Croata', labelEn: 'Croatian', supportedAsOutput: false },
  { code: 'cs', labelPt: 'Tcheco', labelEn: 'Czech', supportedAsOutput: false },
  { code: 'da', labelPt: 'Dinamarquês', labelEn: 'Danish', supportedAsOutput: false },
  { code: 'nl', labelPt: 'Holandês', labelEn: 'Dutch', supportedAsOutput: false },
  { code: 'dz', labelPt: 'Dzongkha', labelEn: 'Dzongkha', supportedAsOutput: false },
  { code: 'en', labelPt: 'Inglês', labelEn: 'English', supportedAsOutput: true },
  { code: 'eo', labelPt: 'Esperanto', labelEn: 'Esperanto', supportedAsOutput: false },
  { code: 'et', labelPt: 'Estoniano', labelEn: 'Estonian', supportedAsOutput: false },
  { code: 'fa', labelPt: 'Persa (Farsi)', labelEn: 'Persian / Farsi', supportedAsOutput: false },
  { code: 'tl', labelPt: 'Filipino (Tagalo)', labelEn: 'Filipino', supportedAsOutput: false },
  { code: 'fi', labelPt: 'Finlandês', labelEn: 'Finnish', supportedAsOutput: false },
  { code: 'fr', labelPt: 'Francês', labelEn: 'French', supportedAsOutput: true },
  { code: 'gl', labelPt: 'Galego', labelEn: 'Galician', supportedAsOutput: false },
  { code: 'ka', labelPt: 'Georgiano', labelEn: 'Georgian', supportedAsOutput: false },
  { code: 'de', labelPt: 'Alemão', labelEn: 'German', supportedAsOutput: true },
  { code: 'el', labelPt: 'Grego', labelEn: 'Greek', supportedAsOutput: false },
  { code: 'gu', labelPt: 'Gujarati', labelEn: 'Gujarati', supportedAsOutput: false },
  { code: 'ht', labelPt: 'Crioulo Haitiano', labelEn: 'Haitian Creole', supportedAsOutput: false },
  { code: 'haw', labelPt: 'Havaiano', labelEn: 'Hawaiian', supportedAsOutput: false },
  { code: 'he', labelPt: 'Hebraico', labelEn: 'Hebrew', supportedAsOutput: false },
  { code: 'hi', labelPt: 'Híndi', labelEn: 'Hindi', supportedAsOutput: true },
  { code: 'hu', labelPt: 'Húngaro', labelEn: 'Hungarian', supportedAsOutput: false },
  { code: 'id', labelPt: 'Indonésio', labelEn: 'Indonesian', supportedAsOutput: true },
  { code: 'it', labelPt: 'Italiano', labelEn: 'Italian', supportedAsOutput: true },
  { code: 'ja', labelPt: 'Japonês', labelEn: 'Japanese', supportedAsOutput: true },
  { code: 'jv', labelPt: 'Javanês', labelEn: 'Javanese', supportedAsOutput: false },
  { code: 'kk', labelPt: 'Cazaque', labelEn: 'Kazakh', supportedAsOutput: false },
  { code: 'ko', labelPt: 'Coreano', labelEn: 'Korean', supportedAsOutput: true },
  { code: 'ku', labelPt: 'Curdo', labelEn: 'Kurdish', supportedAsOutput: false },
  { code: 'la', labelPt: 'Latim', labelEn: 'Latin', supportedAsOutput: false },
  { code: 'lv', labelPt: 'Letão', labelEn: 'Latvian', supportedAsOutput: false },
  { code: 'lt', labelPt: 'Lituano', labelEn: 'Lithuanian', supportedAsOutput: false },
  { code: 'mk', labelPt: 'Macedônio', labelEn: 'Macedonian', supportedAsOutput: false },
  { code: 'ms', labelPt: 'Malaio', labelEn: 'Malay', supportedAsOutput: false },
  { code: 'ml', labelPt: 'Malaiala', labelEn: 'Malayalam', supportedAsOutput: false },
  { code: 'mi', labelPt: 'Maori', labelEn: 'Maori', supportedAsOutput: false },
  { code: 'mn', labelPt: 'Mongol', labelEn: 'Mongolian', supportedAsOutput: false },
  { code: 'ne', labelPt: 'Nepali', labelEn: 'Nepali', supportedAsOutput: false },
  { code: 'no', labelPt: 'Norueguês', labelEn: 'Norwegian', supportedAsOutput: false },
  { code: 'nn', labelPt: 'Nynorsk', labelEn: 'Nynorsk', supportedAsOutput: false },
  { code: 'pl', labelPt: 'Polonês', labelEn: 'Polish', supportedAsOutput: false },
  { code: 'pt', labelPt: 'Português', labelEn: 'Portuguese', supportedAsOutput: true },
  { code: 'pa', labelPt: 'Punjabi', labelEn: 'Punjabi', supportedAsOutput: false },
  { code: 'ro', labelPt: 'Romeno', labelEn: 'Romanian', supportedAsOutput: false },
  { code: 'ru', labelPt: 'Russo', labelEn: 'Russian', supportedAsOutput: true },
  { code: 'sr', labelPt: 'Sérvio', labelEn: 'Serbian', supportedAsOutput: false },
  { code: 'sn', labelPt: 'Shona', labelEn: 'Shona', supportedAsOutput: false },
  { code: 'sk', labelPt: 'Eslovaco', labelEn: 'Slovak', supportedAsOutput: false },
  { code: 'sl', labelPt: 'Esloveno', labelEn: 'Slovenian', supportedAsOutput: false },
  { code: 'es', labelPt: 'Espanhol', labelEn: 'Spanish', supportedAsOutput: true },
  { code: 'sw', labelPt: 'Suaíli', labelEn: 'Swahili', supportedAsOutput: false },
  { code: 'sv', labelPt: 'Sueco', labelEn: 'Swedish', supportedAsOutput: false },
  { code: 'te', labelPt: 'Telugu', labelEn: 'Telugu', supportedAsOutput: false },
  { code: 'th', labelPt: 'Tailandês', labelEn: 'Thai', supportedAsOutput: false },
  { code: 'tr', labelPt: 'Turco', labelEn: 'Turkish', supportedAsOutput: false },
  { code: 'uk', labelPt: 'Ucraniano', labelEn: 'Ukrainian', supportedAsOutput: false },
  { code: 'uz', labelPt: 'Uzbeque', labelEn: 'Uzbek', supportedAsOutput: false },
  { code: 'vi', labelPt: 'Vietnamita', labelEn: 'Vietnamese', supportedAsOutput: true },
  { code: 'cy', labelPt: 'Galês', labelEn: 'Welsh', supportedAsOutput: false },
  { code: 'yo', labelPt: 'Iorubá', labelEn: 'Yoruba', supportedAsOutput: false }
]

export const INPUT_LANGUAGES: Language[] = LANGUAGES
export const OUTPUT_LANGUAGES: Language[] = LANGUAGES.filter(l => l.supportedAsOutput)

export function findLanguage(code: string): Language | undefined {
  return LANGUAGES.find(l => l.code === code)
}

export function labelOf(code: string): string {
  return findLanguage(code)?.labelPt ?? code
}
