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
      isProjectsCollapsed: false,
      toggle: () => set((state) => ({ isCollapsed: !state.isCollapsed })),
      toggleProjects: () =>
        set((state) => ({ isProjectsCollapsed: !state.isProjectsCollapsed })),
    }),
    {
      name: SIDEBAR_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        isCollapsed: state.isCollapsed,
        isProjectsCollapsed: state.isProjectsCollapsed,
      }),
      merge: mergeStoredSidebar,
    },
  ),
)
