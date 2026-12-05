import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import {
  readLocalStorage,
  removeLocalStorage,
  writeLocalStorage,
} from '@shared/utils/local-storage'
import { applyTheme } from '../apply-theme'
import { DEFAULT_THEME, THEME_STORAGE_KEY } from '../constants'
import type { ThemeState } from '../types'
import { mergeStoredTheme } from './utils'

const safeStorage: StateStorage = {
  getItem: readLocalStorage,
  setItem: writeLocalStorage,
  removeItem: removeLocalStorage,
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

export function useTheme() {
  return useThemeStore((state) => state.theme)
}

export function useSetTheme() {
  return useThemeStore((state) => state.setTheme)
}
