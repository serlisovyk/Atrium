import { describe, expect, test } from 'vitest'
import { statusFormSchema } from './statuses.schemas'

describe('statusFormSchema', () => {
  test('accepts a trimmed name with a colour and a category', () => {
    expect(
      statusFormSchema.parse({ name: ' QA ', color: 'pink', category: 'started' }),
    ).toEqual({ name: 'QA', color: 'pink', category: 'started' })
  })

  test.each([
    { name: '   ', color: 'pink', category: 'started' },
    { name: 'x'.repeat(51), color: 'pink', category: 'started' },
    { name: 'QA', color: 'teal', category: 'started' },
    { name: 'QA', color: 'pink', category: 'review' },
    { name: 'QA', color: '', category: 'started' },
  ])('rejects %o', (values) => {
    expect(statusFormSchema.safeParse(values).success).toBe(false)
  })
})
