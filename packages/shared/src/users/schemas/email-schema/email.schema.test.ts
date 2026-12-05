import { describe, expect, test } from 'vitest'
import { emailSchema } from './email.schema'

describe('emailSchema', () => {
  test('trims and lowercases the email', () => {
    expect(emailSchema.parse('  Ada.Lovelace@Example.COM  ')).toBe(
      'ada.lovelace@example.com',
    )
  })

  test.each(['', 'ada', 'ada@', '@example.com', 'ada lovelace@example.com'])(
    'rejects the email "%s"',
    (email) => {
      expect(emailSchema.safeParse(email).success).toBe(false)
    },
  )

  test('rejects an email over 254 characters', () => {
    expect(emailSchema.safeParse(`${'a'.repeat(250)}@example.com`).success).toBe(
      false,
    )
  })
})
