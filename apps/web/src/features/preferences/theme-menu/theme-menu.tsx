import { Monitor, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Menu, MenuItemRadio } from '@atrium/ui'
import { THEMES } from '@features/preferences/constants'
import { MenuTrigger } from '@features/preferences/menu-trigger'
import { useThemeStore } from '@features/preferences/theme-store'

const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon } as const

export function ThemeMenu() {
  const { t } = useTranslation()
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)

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
