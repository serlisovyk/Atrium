import { describe, expect, test } from 'vitest'
import { updateAccountRequestSchema } from './update-account.schema'

describe('updateAccountRequestSchema', () => {
  test('accepts all three fields', () => {
    const request = { name: 'Ada', language: 'en', theme: 'dark' }

    expect(updateAccountRequestSchema.parse(request)).toEqual(request)
  })

  test.each([{ name: 'Ada' }, { language: 'en' }, { theme: 'light' }])(
    'accepts the partial request %o',
    (request) => {
      expect(updateAccountRequestSchema.parse(request)).toEqual(request)
    },
  )

  test('trims the name', () => {
    const parsed = updateAccountRequestSchema.parse({ name: '  Ada  ' })

    expect(parsed.name).toBe('Ada')
  })

  test.each(['uk', 'en'])('accepts the language "%s"', (language) => {
    expect(updateAccountRequestSchema.safeParse({ language }).success).toBe(true)
  })

  test.each(['system', 'light', 'dark'])('accepts the theme "%s"', (theme) => {
    expect(updateAccountRequestSchema.safeParse({ theme }).success).toBe(true)
  })

  test.each([
    ['name', ''],
    ['name', '   '],
    ['name', 'x'.repeat(101)],
    ['language', 'de'],
    ['language', ''],
    ['theme', 'blue'],
    ['theme', 'Dark'],
  ])('rejects %s "%s"', (field, value) => {
    const result = updateAccountRequestSchema.safeParse({ [field]: value })

    expect(result.success).toBe(false)
  })

  test.each([{}, { email: 'grace@example.com' }, { name: undefined }])(
    'rejects the request %o without any of the three fields',
    (request) => {
      expect(updateAccountRequestSchema.safeParse(request).success).toBe(false)
    },
  )

  test('leaves other fields out', () => {
    const parsed = updateAccountRequestSchema.parse({
      name: 'Ada',
      email: 'grace@example.com',
      id: 'x',
    })

    expect(parsed).toEqual({ name: 'Ada' })
  })
})
