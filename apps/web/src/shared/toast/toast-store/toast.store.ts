import { create } from 'zustand'
import type { ToastState } from '../types'

export const useToastStore = create<ToastState>()((set) => ({
  message: null,
  show: (message) => set({ message }),
  close: () => set({ message: null }),
}))
