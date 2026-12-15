import { useAccessibilityStore } from '../../accessibility-store'
import { setLanguage } from '../../set-language'
import { useThemeStore } from '../../theme-store'
import type { AccountPreferences } from '../../types'
import { pickAccessibility } from '../pick-accessibility'

export function applyAccountPreferences(preferences: AccountPreferences) {
  setLanguage(preferences.language)
  useThemeStore.getState().setTheme(preferences.theme)
  useAccessibilityStore.getState().setAccessibility(pickAccessibility(preferences))
}
