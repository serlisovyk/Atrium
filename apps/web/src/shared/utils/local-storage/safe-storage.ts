import { z } from 'zod'
import type { StateStorage } from 'zustand/middleware'
import { storage } from './local-storage'

const storedTextSchema = z.string()

export const safeStorage: StateStorage = {
  getItem: (key) => storage.read(key, storedTextSchema),
  setItem: (key, value) => storage.write(key, value),
  removeItem: (key) => storage.remove(key),
}
