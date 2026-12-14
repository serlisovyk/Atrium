import { useTranslation } from 'react-i18next'
import { getCurrentLanguage } from '@shared/i18n'
import { SHOWCASE_SAMPLES } from '../../constants'

export function useShowcaseSamples() {
  const { i18n } = useTranslation()

  return SHOWCASE_SAMPLES[getCurrentLanguage(i18n.language)]
}
