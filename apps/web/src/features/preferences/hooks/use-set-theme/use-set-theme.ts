import { useThemeStore } from '../../theme-store'
import type { Theme } from '../../types'
import { useSavePreferences } from '../use-save-preferences'

export function useSetTheme() {
  const setTheme = useThemeStore((state) => state.setTheme)

  const savePreferences = useSavePreferences()

  return (theme: Theme) => {
    setTheme(theme)
    savePreferences({ theme })
  }
}
