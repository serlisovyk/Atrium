import { useTranslation } from 'react-i18next'
import { Menu } from '@atrium/ui'
import { THEME_ICONS } from '../../constants'
import { useTheme } from '../../hooks'
import type { HeaderControlProps } from '../../types'
import { MenuTrigger } from '../menu-trigger'
import { ThemeOptions } from '../theme-options'

export function ThemeMenu({ hasTooltip }: HeaderControlProps) {
  const { t } = useTranslation()

  const theme = useTheme()

  const label = t('preferences.theme.label')

  return (
    <Menu
      label={label}
      trigger={<MenuTrigger icon={THEME_ICONS[theme]} label={label} />}
      tooltip={hasTooltip ? label : undefined}
    >
      <ThemeOptions />
    </Menu>
  )
}
