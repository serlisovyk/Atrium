import { i18n, LANGUAGE_STORAGE_KEY, type Language } from '@shared/i18n'
import { writeLocalStorage } from '@shared/utils/local-storage'

export function setLanguage(language: Language) {
  writeLocalStorage(LANGUAGE_STORAGE_KEY, language)

  void i18n.changeLanguage(language)
}
