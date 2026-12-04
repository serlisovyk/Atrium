import { useTranslation } from 'react-i18next'
import { Menu, MenuItemRadio } from '@atrium/ui'
import { setLanguage } from '@features/preferences/set-language'
import { DEFAULT_LANGUAGE, LANGUAGES } from '@shared/i18n'

export function LanguageMenu() {
  const { t, i18n } = useTranslation()
  const currentLanguage =
    LANGUAGES.find((language) => i18n.language.startsWith(language)) ??
    DEFAULT_LANGUAGE

  return (
    <Menu
      label={t('preferences.language.label')}
      trigger={t('preferences.language.label')}
    >
      {LANGUAGES.map((language) => (
        <MenuItemRadio
          key={language}
          isChecked={currentLanguage === language}
          onSelect={() => {
            setLanguage(language)
          }}
        >
          {t(`preferences.language.${language}`)}
        </MenuItemRadio>
      ))}
    </Menu>
  )
}
