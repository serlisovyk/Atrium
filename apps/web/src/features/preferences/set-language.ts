import { i18n, LANGUAGE_STORAGE_KEY, type Language } from '@shared/i18n'

function storeLanguage(language: Language) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    return
  }
}

export function setLanguage(language: Language) {
  storeLanguage(language)

  void i18n.changeLanguage(language)
}
