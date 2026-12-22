import {
  AccessibilityButton,
  LanguageMenu,
  PreferencesMenu,
  ThemeMenu,
} from '@features/preferences'
import { useIsDesktop } from '../../hooks'

export function HeaderPreferences() {
  const isDesktop = useIsDesktop()

  if (!isDesktop) return <PreferencesMenu />

  return (
    <>
      <LanguageMenu hasTooltip />
      <ThemeMenu hasTooltip />
      <AccessibilityButton hasTooltip />
    </>
  )
}
