import { DEFAULT_LANGUAGE } from '../../constants'
import { findLanguage } from '../find-language'
import type { Language } from '../../types'

export function detectLanguage(
  stored: Language | null,
  browserLanguages: readonly string[],
): Language {
  if (stored) return stored

  for (const browserLanguage of browserLanguages) {
    const language = findLanguage(browserLanguage)

    if (language) return language
  }

  return DEFAULT_LANGUAGE
}
