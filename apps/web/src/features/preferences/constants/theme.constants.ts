import { Monitor, Moon, Sun } from 'lucide-react'

export const THEMES = ['system', 'light', 'dark'] as const

export const DEFAULT_THEME = 'system'

export const THEME_STORAGE_KEY = 'atrium.theme'

export const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon } as const
