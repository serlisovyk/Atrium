import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { storage } from '@shared/utils/local-storage'
import { applyTheme } from '../apply-theme'
import { DEFAULT_THEME, THEME_STORAGE_KEY } from '../constants'
import { storedTextSchema } from '../schemas'
import type { ThemeState } from '../types'
import { mergeStoredTheme } from './utils'

const safeStorage: StateStorage = {
  getItem: (key) => storage.read(key, storedTextSchema),
  setItem: (key, value) => storage.write(key, value),
  removeItem: (key) => storage.remove(key),
}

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
