import { describe, expect, test } from 'vitest'
import {
  emailSchema,
  languageSchema,
  nameSchema,
  textSizeSchema,
  themeSchema,
  userSchema,
} from './user.schemas'

describe('emailSchema', () => {
  test('trims and lowercases the email', () => {
    expect(emailSchema.parse('  Ada.Lovelace@Example.COM  ')).toBe(
      'ada.lovelace@example.com',
    )
  })

  test.each(['', 'ada', 'ada@', '@example.com', 'ada lovelace@example.com'])(
    'rejects the email "%s"',
    (email) => expect(emailSchema.safeParse(email).success).toBe(false),
  )

  test('rejects an email over 254 characters', () => {
    expect(emailSchema.safeParse(`${'a'.repeat(250)}@example.com`).success).toBe(
      false,
    )
  })
})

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

describe('languageSchema', () => {
  test.each(['uk', 'en'])('accepts the language "%s"', (language) => {
    expect(languageSchema.parse(language)).toBe(language)
  })

  test.each(['', 'UK', 'de', 'ukr', ' en'])(
    'rejects the language "%s"',
    (language) => expect(languageSchema.safeParse(language).success).toBe(false),
  )
})

describe('textSizeSchema', () => {
  test.each(['standard', 'large', 'xlarge'])(
    'accepts the text size "%s"',
    (size) => {
      expect(textSizeSchema.parse(size)).toBe(size)
    },
  )

  test.each(['', 'Large', '112', 'huge'])('rejects the text size "%s"', (size) => {
    expect(textSizeSchema.safeParse(size).success).toBe(false)
  })
})

describe('themeSchema', () => {
  test.each(['system', 'light', 'dark'])('accepts the theme "%s"', (theme) => {
    expect(themeSchema.parse(theme)).toBe(theme)
  })

  test.each(['', 'Dark', 'auto', 'blue'])('rejects the theme "%s"', (theme) => {
    expect(themeSchema.safeParse(theme).success).toBe(false)
  })
})

const USER = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  language: 'uk',
  theme: 'system',
  textSize: 'standard',
  highContrast: false,
  underlineLinks: false,
  reduceMotion: false,
  avatarUrl: null,
}

describe('userSchema', () => {
  test('accepts a user', () => expect(userSchema.parse(USER)).toEqual(USER))

  test('keeps only the public fields', () => {
    const parsed = userSchema.parse({
      ...USER,
      passwordHash: '$argon2id$x',
    })

    expect(parsed).toEqual(USER)
  })

  test('accepts the link of an avatar', () => {
    const user = { ...USER, avatarUrl: 'https://storage.example.com/a?b=1' }

    expect(userSchema.parse(user)).toEqual(user)
  })

  test.each([undefined, 'not a link'])('rejects the avatarUrl %s', (avatarUrl) => {
    expect(userSchema.safeParse({ ...USER, avatarUrl }).success).toBe(false)
  })

  test('rejects an id that is not a UUID', () => {
    expect(userSchema.safeParse({ ...USER, id: '42' }).success).toBe(false)
  })

  test('rejects an email that is not an email', () => {
    expect(userSchema.safeParse({ ...USER, email: 'ada' }).success).toBe(false)
  })

  test('rejects a language outside the list', () => {
    expect(userSchema.safeParse({ ...USER, language: 'de' }).success).toBe(false)
  })

  test('rejects a theme outside the list', () => {
    expect(userSchema.safeParse({ ...USER, theme: 'blue' }).success).toBe(false)
  })

  test('rejects a text size outside the list', () => {
    expect(userSchema.safeParse({ ...USER, textSize: 'huge' }).success).toBe(false)
  })

  test.each([
    'language',
    'theme',
    'textSize',
    'highContrast',
    'underlineLinks',
    'reduceMotion',
  ])('rejects a user without the %s', (field) => {
    const user = { ...USER, [field]: undefined }

    expect(userSchema.safeParse(user).success).toBe(false)
  })
})
