import { useTranslation } from 'react-i18next'
import { Menu, MenuItemRadio } from '@atrium/ui'
import { THEMES } from '@features/preferences/constants'
import { useThemeStore } from '@features/preferences/theme-store'

export function ThemeMenu() {
  const { t } = useTranslation()
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)

  return (
    <Menu
      label={t('preferences.theme.label')}
      trigger={t('preferences.theme.label')}
    >
      {THEMES.map((item) => (
        <MenuItemRadio
          key={item}
          isChecked={theme === item}
          onSelect={() => {
            setTheme(item)
          }}
        >
          {t(`preferences.theme.${item}`)}
        </MenuItemRadio>
      ))}
    </Menu>
  )
}
