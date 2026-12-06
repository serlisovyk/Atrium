import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { safeStorage } from '@shared/utils/local-storage'
import { applyTheme } from '../apply-theme'
import { DEFAULT_THEME, THEME_STORAGE_KEY } from '../constants'
import type { ThemeState } from '../types'
import { mergeStoredTheme } from './utils'

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: THEME_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({ theme: state.theme }),
      merge: mergeStoredTheme,
    },
  ),
)

useThemeStore.subscribe((state) => applyTheme(state.theme))
