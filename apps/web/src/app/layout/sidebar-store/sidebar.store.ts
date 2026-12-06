import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { SidebarState } from '@app/types'
import { safeStorage } from '@shared/utils/local-storage'
import { SIDEBAR_STORAGE_KEY } from '../constants'
import { mergeStoredSidebar } from './utils'

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      isCollapsed: false,
      toggle: () => set((state) => ({ isCollapsed: !state.isCollapsed })),
    }),
    {
      name: SIDEBAR_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({ isCollapsed: state.isCollapsed }),
      merge: mergeStoredSidebar,
    },
  ),
)
