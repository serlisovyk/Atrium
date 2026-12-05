import type { SessionLostListener } from '../types'

const listeners = new Set<SessionLostListener>()

export const sessionLostEmitter = {
  subscribe: (listener: SessionLostListener) => {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  },
  emit: () => {
    for (const listener of listeners) {
      listener()
    }
  },
}
