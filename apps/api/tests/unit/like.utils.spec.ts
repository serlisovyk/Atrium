import { describe, expect, test } from 'vitest'
import { escapeLikeText } from '@shared/utils'

describe('escapeLikeText', () => {
  test('leaves a plain text as it is', () => {
    expect(escapeLikeText('Marta')).toBe('Marta')
  })

  test.each([
    ['100%', String.raw`100\%`],
    ['a_b', String.raw`a\_b`],
    [String.raw`a\b`, String.raw`a\\b`],
    ['%_%', String.raw`\%\_\%`],
  ])('escapes the wildcards of %s', (text, escaped) => {
    expect(escapeLikeText(text)).toBe(escaped)
  })
})
