import type { Theme } from '@features/preferences'

export function getThemeAttribute(): Theme {
  const { theme } = document.documentElement.dataset

  return theme === 'light' || theme === 'dark' ? theme : 'system'
}
