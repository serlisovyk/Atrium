import { useThemeStore } from '../../theme-store'

export function useSetTheme() {
  return useThemeStore((state) => state.setTheme)
}
