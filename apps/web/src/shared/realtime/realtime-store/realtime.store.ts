import { create } from 'zustand'
import type { RealtimeState } from '../types'

export const useRealtimeStore = create<RealtimeState>()((set) => ({
  isOffline: false,
  setOffline: (isOffline) => set({ isOffline }),
}))
