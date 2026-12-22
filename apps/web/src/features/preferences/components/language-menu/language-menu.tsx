import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Menu } from '@atrium/ui'
import { LanguageOptions } from '../language-options'
import { MenuTrigger } from '../menu-trigger'

export function LanguageMenu() {
  const { t } = useTranslation()

  return (
    <Menu
      label={t('preferences.language.label')}
      trigger={<MenuTrigger icon={Globe} label={t('preferences.language.label')} />}
    >
      <LanguageOptions />
    </Menu>
  )
}
