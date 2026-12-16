import { create } from 'zustand'
import type { SearchState } from '../types'

export const useSearchStore = create<SearchState>()((set) => ({
  isOpen: false,
  openCount: 0,
  open: () => {
    set((state) => {
      if (state.isOpen) return state

      return { isOpen: true, openCount: state.openCount + 1 }
    })
  },
  close: () => set({ isOpen: false }),
}))
