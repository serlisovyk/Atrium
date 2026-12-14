import { describe, expect, test } from 'vitest'
import { draftSchema } from './drafts.schemas'

describe('draftSchema', () => {
  test('parses a stored draft', () => {
    const stored = JSON.stringify({ text: 'Hello', savedAt: 5 })

    expect(draftSchema.parse(stored)).toEqual({ text: 'Hello', savedAt: 5 })
  })

  test.each([
    ['text that is not JSON', 'Hello'],
    ['JSON that is not a draft', '{"text":1}'],
    ['a draft with an empty text', '{"text":"","savedAt":5}'],
    ['a draft with no time', '{"text":"Hello"}'],
  ])('rejects %s', (_name, stored) => {
    expect(draftSchema.safeParse(stored).success).toBe(false)
  })
})
