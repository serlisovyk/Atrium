import { useTranslation } from 'react-i18next'
import { MenuItemRadio } from '@atrium/ui'
import { getCurrentLanguage, LANGUAGES } from '@shared/i18n'
import { useSetLanguage } from '../../hooks'

export function LanguageOptions() {
  const { t, i18n } = useTranslation()

  const setLanguage = useSetLanguage()

  const currentLanguage = getCurrentLanguage(i18n.language)

  return LANGUAGES.map((language) => (
    <MenuItemRadio
      key={language}
      isChecked={currentLanguage === language}
      onSelect={() => setLanguage(language)}
    >
      {t(`preferences.language.${language}`)}
    </MenuItemRadio>
  ))
}
