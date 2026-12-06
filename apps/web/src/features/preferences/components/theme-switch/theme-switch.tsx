import { useTranslation } from 'react-i18next'
import { SegmentedSwitch } from '@atrium/ui'
import { THEME_ICONS, THEMES } from '../../constants'
import { useSetTheme, useTheme } from '../../hooks'

export function ThemeSwitch() {
  const { t } = useTranslation()

  const theme = useTheme()
  const setTheme = useSetTheme()

  const options = THEMES.map((item) => ({
    value: item,
    label: t(`preferences.theme.${item}`),
    icon: THEME_ICONS[item],
  }))

  return (
    <SegmentedSwitch
      label={t('preferences.theme.label')}
      options={options}
      value={theme}
      onChange={setTheme}
    />
  )
}
