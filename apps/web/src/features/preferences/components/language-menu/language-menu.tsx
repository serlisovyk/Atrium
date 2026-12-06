import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Menu, MenuItemRadio } from '@atrium/ui'
import { getCurrentLanguage, LANGUAGES } from '@shared/i18n'
import { useSetLanguage } from '../../hooks'
import { MenuTrigger } from '../menu-trigger'

export function LanguageMenu() {
  const { t, i18n } = useTranslation()

  const setLanguage = useSetLanguage()

  const currentLanguage = getCurrentLanguage(i18n.language)

  return (
    <Menu
      label={t('preferences.language.label')}
      trigger={<MenuTrigger icon={Globe} label={t('preferences.language.label')} />}
    >
      {LANGUAGES.map((language) => (
        <MenuItemRadio
          key={language}
          isChecked={currentLanguage === language}
          onSelect={() => setLanguage(language)}
        >
          {t(`preferences.language.${language}`)}
        </MenuItemRadio>
      ))}
    </Menu>
  )
}
