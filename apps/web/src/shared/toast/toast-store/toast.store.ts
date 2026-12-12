import { create } from 'zustand'
import type { ToastState } from '../types'

export const useToastStore = create<ToastState>()((set) => ({
  message: null,
  link: null,
  show: (message, link) => set({ message, link: link ?? null }),
  close: () => set({ message: null, link: null }),
}))
