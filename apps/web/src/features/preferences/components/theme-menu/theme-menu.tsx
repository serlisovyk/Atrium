import { useTranslation } from 'react-i18next'
import { Menu } from '@atrium/ui'
import { THEME_ICONS } from '../../constants'
import { useTheme } from '../../hooks'
import { MenuTrigger } from '../menu-trigger'
import { ThemeOptions } from '../theme-options'

export function ThemeMenu() {
  const { t } = useTranslation()

  const theme = useTheme()

  return (
    <Menu
      label={t('preferences.theme.label')}
      trigger={
        <MenuTrigger
          icon={THEME_ICONS[theme]}
          label={t('preferences.theme.label')}
        />
      }
    >
      <ThemeOptions />
    </Menu>
  )
}
