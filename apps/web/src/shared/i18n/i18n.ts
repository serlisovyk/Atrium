import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { DEFAULT_LANGUAGE } from '@shared/i18n/constants'
import { detectLanguage } from '@shared/i18n/detect-language'
import { en, uk } from '@shared/i18n/locales'
import { readStoredLanguage } from '@shared/i18n/read-stored-language'

const initialLanguage = detectLanguage(readStoredLanguage(), navigator.languages)

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
})

void i18n.use(initReactI18next).init({
  resources: { uk: { translation: uk }, en: { translation: en } },
  lng: initialLanguage,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
})

document.documentElement.lang = initialLanguage

export { i18n }
