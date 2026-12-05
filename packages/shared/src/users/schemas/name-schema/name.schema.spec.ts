import { describe, expect, test } from 'vitest'
import { nameSchema } from './name.schema'

describe('nameSchema', () => {
  test('trims the name', () => {
    expect(nameSchema.parse('  Ada Lovelace  ')).toBe('Ada Lovelace')
  })

  test.each(['', '   '])('rejects the blank name "%s"', (name) => {
    expect(nameSchema.safeParse(name).success).toBe(false)
  })

  test.each([
    [1, true],
    [100, true],
    [101, false],
  ])('a name of %i characters is accepted: %s', (length, isAccepted) => {
    expect(nameSchema.safeParse('x'.repeat(length)).success).toBe(isAccepted)
  })
})
