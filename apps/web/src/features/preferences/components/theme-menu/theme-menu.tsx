import { useTranslation } from 'react-i18next'
import { Menu, MenuItemRadio } from '@atrium/ui'
import { THEME_ICONS, THEMES } from '../../constants'
import { MenuTrigger } from '../menu-trigger'
import { useSetTheme, useTheme } from '../../hooks'

export function ThemeMenu() {
  const { t } = useTranslation()

  const theme = useTheme()
  const setTheme = useSetTheme()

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
      {THEMES.map((item) => (
        <MenuItemRadio
          key={item}
          isChecked={theme === item}
          onSelect={() => setTheme(item)}
        >
          {t(`preferences.theme.${item}`)}
        </MenuItemRadio>
      ))}
    </Menu>
  )
}
