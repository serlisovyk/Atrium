import { create } from 'zustand'
import type { CreateTaskState } from '../types'

export const useCreateTaskStore = create<CreateTaskState>()((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}))
