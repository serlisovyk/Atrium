import { useTranslation } from 'react-i18next'
import { SegmentedSwitch } from '@atrium/ui'
import { getCurrentLanguage, LANGUAGES } from '@shared/i18n'
import { useSetLanguage } from '../../hooks'

export function LanguageSwitch() {
  const { t, i18n } = useTranslation()

  const setLanguage = useSetLanguage()

  const options = LANGUAGES.map((language) => ({
    value: language,
    label: t(`preferences.language.${language}`),
  }))

  return (
    <SegmentedSwitch
      label={t('preferences.language.label')}
      options={options}
      value={getCurrentLanguage(i18n.language)}
      onChange={setLanguage}
    />
  )
}
