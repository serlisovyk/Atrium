import { Monitor, Moon, Sun } from 'lucide-react'

export { DEFAULT_THEME, THEMES } from '@atrium/shared'

export const THEME_STORAGE_KEY = 'atrium.theme'

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon } as const
