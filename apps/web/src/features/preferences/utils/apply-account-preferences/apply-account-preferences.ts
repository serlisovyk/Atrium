import type { User } from '@atrium/shared'
import { setLanguage } from '../../set-language'
import { useThemeStore } from '../../theme-store'

export function applyAccountPreferences({
  language,
  theme,
}: Pick<User, 'language' | 'theme'>) {
  setLanguage(language)
  useThemeStore.getState().setTheme(theme)
}
