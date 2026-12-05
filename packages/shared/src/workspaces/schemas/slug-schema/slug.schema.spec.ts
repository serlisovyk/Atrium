import { describe, expect, test } from 'vitest'
import { slugSchema } from './slug.schema'

describe('slugSchema', () => {
  test.each(['abc', 'mii-prostir', 'team-2', '2026', 'a-b', 'a--b', 'a'.repeat(48)])(
    'accepts the slug "%s"',
    (slug) => {
      expect(slugSchema.parse(slug)).toBe(slug)
    },
  )

  test.each([
    ['empty', ''],
    ['2 characters', 'ab'],
    ['49 characters', 'a'.repeat(49)],
    ['an upper case letter', 'Team'],
    ['a space', 'my team'],
    ['an underscore', 'my_team'],
    ['a Cyrillic letter', 'мій-простір'],
    ['a leading hyphen', '-team'],
    ['a trailing hyphen', 'team-'],
  ])('rejects a slug with %s', (_label, slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(false)
  })
})
