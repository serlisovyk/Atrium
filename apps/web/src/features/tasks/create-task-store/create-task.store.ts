import { create } from 'zustand'
import type { CreateTaskState } from '../types'

export const useCreateTaskStore = create<CreateTaskState>()((set) => ({
  isOpen: false,
  statusId: null,
  isFromTemplate: false,
  openCount: 0,
  open: (statusId) =>
    set((state) => ({
      isOpen: true,
      statusId: statusId ?? null,
      isFromTemplate: false,
      openCount: state.openCount + 1,
    })),
  openFromTemplate: (statusId) =>
    set((state) => ({
      isOpen: true,
      statusId: statusId ?? null,
      isFromTemplate: true,
      openCount: state.openCount + 1,
    })),
  close: () => set({ isOpen: false, statusId: null, isFromTemplate: false }),
}))
