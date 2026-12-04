import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { applyTheme } from '@features/preferences/apply-theme'
import { THEME_STORAGE_KEY, THEMES } from '@features/preferences/constants'
import type { Theme } from '@features/preferences/types'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      return
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      return
    }
  },
}

function isTheme(value: unknown): value is Theme {
  return THEMES.some((theme) => theme === value)
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => {
        set({ theme })
      },
    }),
    {
      name: THEME_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({ theme: state.theme }),
      merge: (persisted, current) => {
        if (
          typeof persisted === 'object' &&
          persisted !== null &&
          'theme' in persisted &&
          isTheme(persisted.theme)
        ) {
          return { ...current, theme: persisted.theme }
        }

        return current
      },
    },
  ),
)

useThemeStore.subscribe((state) => {
  applyTheme(state.theme)
})
