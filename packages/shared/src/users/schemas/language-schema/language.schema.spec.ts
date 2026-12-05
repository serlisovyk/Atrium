import { describe, expect, test } from 'vitest'
import { languageSchema } from './language.schema'

describe('languageSchema', () => {
  test.each(['uk', 'en'])('accepts the language "%s"', (language) => {
    expect(languageSchema.parse(language)).toBe(language)
  })

  test.each(['', 'UK', 'de', 'ukr', ' en'])(
    'rejects the language "%s"',
    (language) => {
      expect(languageSchema.safeParse(language).success).toBe(false)
    },
  )
})
