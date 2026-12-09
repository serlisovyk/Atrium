import { create } from 'zustand'
import type { CreateTaskState } from '../types'

export const useCreateTaskStore = create<CreateTaskState>()((set) => ({
  isOpen: false,
  statusId: null,
  open: (statusId) => set({ isOpen: true, statusId: statusId ?? null }),
  close: () => set({ isOpen: false, statusId: null }),
}))
