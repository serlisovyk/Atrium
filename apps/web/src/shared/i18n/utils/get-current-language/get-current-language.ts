import { DEFAULT_LANGUAGE } from '../../constants'
import { findLanguage } from '../find-language'
import type { Language } from '../../types'

export function getCurrentLanguage(code: string): Language {
  return findLanguage(code) ?? DEFAULT_LANGUAGE
}
