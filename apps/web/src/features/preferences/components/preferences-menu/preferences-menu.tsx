import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Menu, MenuGroup, MenuItem } from '@atrium/ui'
import { AccessibilityDialog } from '../accessibility-dialog'
import { LanguageOptions } from '../language-options'
import { MenuTrigger } from '../menu-trigger'
import { ThemeOptions } from '../theme-options'

export function PreferencesMenu() {
  const { t } = useTranslation()

  const [isAccessibilityOpen, setIsAccessibilityOpen] = useState(false)

  return (
    <>
      <Menu
        label={t('preferences.menu.label')}
        trigger={
          <MenuTrigger
            icon={SlidersHorizontal}
            label={t('preferences.menu.label')}
          />
        }
      >
        <MenuGroup label={t('preferences.language.label')}>
          <LanguageOptions />
        </MenuGroup>
        <MenuGroup label={t('preferences.theme.label')}>
          <ThemeOptions />
        </MenuGroup>
        <MenuItem onSelect={() => setIsAccessibilityOpen(true)}>
          {t('preferences.accessibility.label')}
        </MenuItem>
      </Menu>
      <AccessibilityDialog
        isOpen={isAccessibilityOpen}
        onClose={() => setIsAccessibilityOpen(false)}
      />
    </>
  )
}
