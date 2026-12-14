import { useTranslation } from 'react-i18next'
import { getCurrentLanguage } from '@shared/i18n'

export function useHelpLanguage() {
  const { i18n } = useTranslation()

  return getCurrentLanguage(i18n.language)
}
