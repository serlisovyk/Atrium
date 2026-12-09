import { describe, expect, test, vi } from 'vitest'
import { tabIdSchema } from '@atrium/shared'
import { createTabId } from './create-tab-id'

describe('createTabId', () => {
  test('makes a UUID the API accepts as a tab id', () => {
    expect(tabIdSchema.safeParse(createTabId()).success).toBe(true)
  })

  test('makes another id on every call', () => {
    expect(createTabId()).not.toBe(createTabId())
  })

  test('works where randomUUID is missing, as on a plain http address', () => {
    vi.stubGlobal('crypto', {
      getRandomValues: crypto.getRandomValues.bind(crypto),
    })

    expect(tabIdSchema.safeParse(createTabId()).success).toBe(true)
  })
})
