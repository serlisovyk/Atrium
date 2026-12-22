import { useTranslation } from 'react-i18next'
import { MenuItemRadio } from '@atrium/ui'
import { THEMES } from '../../constants'
import { useSetTheme, useTheme } from '../../hooks'

export function ThemeOptions() {
  const { t } = useTranslation()

  const theme = useTheme()
  const setTheme = useSetTheme()

  return THEMES.map((item) => (
    <MenuItemRadio
      key={item}
      isChecked={theme === item}
      onSelect={() => setTheme(item)}
    >
      {t(`preferences.theme.${item}`)}
    </MenuItemRadio>
  ))
}
