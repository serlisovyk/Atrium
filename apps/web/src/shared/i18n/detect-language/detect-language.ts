import { DEFAULT_LANGUAGE, LANGUAGES } from '@shared/i18n/constants'
import type { Language } from '@shared/i18n/types'

function findLanguage(code: string): Language | undefined {
  const normalizedCode = code.toLowerCase()

  return LANGUAGES.find((language) => normalizedCode.startsWith(language))
}

export function detectLanguage(
  stored: string | null,
  browserLanguages: readonly string[],
): Language {
  const storedLanguage = LANGUAGES.find((language) => language === stored)

  if (storedLanguage) {
    return storedLanguage
  }

  for (const browserLanguage of browserLanguages) {
    const language = findLanguage(browserLanguage)

    if (language) {
      return language
    }
  }

  return DEFAULT_LANGUAGE
}
