import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Menu } from '@atrium/ui'
import type { HeaderControlProps } from '../../types'
import { LanguageOptions } from '../language-options'
import { MenuTrigger } from '../menu-trigger'

export function LanguageMenu({ hasTooltip }: HeaderControlProps) {
  const { t } = useTranslation()

  const label = t('preferences.language.label')

  return (
    <Menu
      label={label}
      trigger={<MenuTrigger icon={Globe} label={label} />}
      tooltip={hasTooltip ? label : undefined}
    >
      <LanguageOptions />
    </Menu>
  )
}
