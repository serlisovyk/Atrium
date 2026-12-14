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

  keys(prefix: string): string[] {
    try {
      const keys: string[] = []

      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index)

        if (key?.startsWith(prefix)) keys.push(key)
      }

      return keys
    } catch {
      return []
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
