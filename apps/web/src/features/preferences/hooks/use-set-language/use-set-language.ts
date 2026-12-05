import type { Language } from '@shared/i18n'
import { setLanguage } from '../../set-language'
import { useSavePreferences } from '../use-save-preferences'

export function useSetLanguage() {
  const savePreferences = useSavePreferences()

  return (language: Language) => {
    setLanguage(language)
    savePreferences({ language })
  }
}
