import { create } from 'zustand'
import type { ToastState } from '../types'

export const useToastStore = create<ToastState>()((set) => ({
  message: null,
  link: null,
  action: null,
  show: (message, link) => set({ message, link: link ?? null, action: null }),
  showWithAction: (message, action) => set({ message, link: null, action }),
  close: () => set({ message: null, link: null, action: null }),
}))
