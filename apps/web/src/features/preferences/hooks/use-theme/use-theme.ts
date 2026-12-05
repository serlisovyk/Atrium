import { useThemeStore } from '../../theme-store'

export function useTheme() {
  return useThemeStore((state) => state.theme)
}
