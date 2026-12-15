import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { safeStorage } from '@shared/utils/local-storage'
import { applyAccessibility } from '../apply-accessibility'
import { ACCESSIBILITY_STORAGE_KEY, DEFAULT_ACCESSIBILITY } from '../constants'
import type { AccessibilityState } from '../types'
import { pickAccessibility } from '../utils/pick-accessibility'
import { mergeStoredAccessibility } from './utils'

export const useAccessibilityStore = create<AccessibilityState>()(
  persist(
    (set) => ({
      ...DEFAULT_ACCESSIBILITY,
      setAccessibility: (changes) => set(changes),
      resetAccessibility: () => {
        set(DEFAULT_ACCESSIBILITY)
        useAccessibilityStore.persist.clearStorage()
      },
    }),
    {
      name: ACCESSIBILITY_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: pickAccessibility,
      merge: mergeStoredAccessibility,
    },
  ),
)

useAccessibilityStore.subscribe(applyAccessibility)
