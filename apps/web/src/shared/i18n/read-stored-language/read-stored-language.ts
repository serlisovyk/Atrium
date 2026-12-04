import { LANGUAGE_STORAGE_KEY } from '@shared/i18n/constants'

export function readStoredLanguage(): string | null {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch {
    return null
  }
}
