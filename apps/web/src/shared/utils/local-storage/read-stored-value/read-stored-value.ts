import type { z } from 'zod'
import { readLocalStorage } from '../read-local-storage'

export function readStoredValue<T>(key: string, schema: z.ZodType<T>): T | null {
  const stored = schema.safeParse(readLocalStorage(key))

  if (!stored.success) return null

  return stored.data
}
