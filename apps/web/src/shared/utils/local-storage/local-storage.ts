import type { z } from 'zod'

class LocalStorage {
  read<T>(key: string, schema: z.ZodType<T>): T | null {
    try {
      const storedValue = schema.safeParse(localStorage.getItem(key))

      if (!storedValue.success) return null

      return storedValue.data
    } catch {
      return null
    }
  }

  write(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      return
    }
  }

  remove(key: string) {
    try {
      localStorage.removeItem(key)
    } catch {
      return
    }
  }
}

export const storage = new LocalStorage()
