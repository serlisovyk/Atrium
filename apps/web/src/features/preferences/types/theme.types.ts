import type { THEMES } from '../constants'

export type Theme = (typeof THEMES)[number]

export interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export interface ApplyThemeOptions {
  animated?: boolean
}
