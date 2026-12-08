import { create } from 'zustand'
import type { ShortcutsState } from '../types'

export const useShortcutsStore = create<ShortcutsState>()((set) => ({
  isDialogOpen: false,
  open: () => set({ isDialogOpen: true }),
  close: () => set({ isDialogOpen: false }),
}))
