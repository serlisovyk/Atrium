import { LANGUAGES } from '../../constants'
import type { Language } from '../../types'

export function findLanguage(code: string): Language | undefined {
  const normalizedCode = code.toLowerCase()

  return LANGUAGES.find((language) => normalizedCode.startsWith(language))
}
