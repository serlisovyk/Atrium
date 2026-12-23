import { describe, expect, test } from 'vitest'
import {
  accountResponseSchema,
  deleteAccountRequestSchema,
  ownedWorkspacesDetailsSchema,
  setAvatarRequestSchema,
  updateAccountRequestSchema,
} from './account.schemas'

describe('accountResponseSchema', () => {
  const user = {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatarUrl: null,
    language: 'en',
    theme: 'dark',
    textSize: 'large',
    highContrast: true,
    underlineLinks: false,
    reduceMotion: true,
  }

  test('accepts a user', () => {
    expect(accountResponseSchema.parse({ user })).toEqual({ user })
  })

  test('leaves the hash out of the user', () => {
    const parsed = accountResponseSchema.parse({
      user: { ...user, passwordHash: '$argon2id$x' },
    })

    expect(Object.keys(parsed.user)).toEqual([
      'id',
      'email',
      'name',
      'language',
      'theme',
      'textSize',
      'highContrast',
      'underlineLinks',
      'reduceMotion',
      'avatarUrl',
    ])
  })
})

describe('updateAccountRequestSchema', () => {
  test('accepts every field', () => {
    const request = {
      name: 'Ada',
      language: 'en',
      theme: 'dark',
      textSize: 'xlarge',
      highContrast: true,
      underlineLinks: true,
      reduceMotion: false,
    }

    expect(updateAccountRequestSchema.parse(request)).toEqual(request)
  })

  test.each([
    { name: 'Ada' },
    { language: 'en' },
    { theme: 'light' },
    { textSize: 'large' },
    { highContrast: false },
    { underlineLinks: true },
    { reduceMotion: false },
  ])('accepts the partial request %o', (request) =>
    expect(updateAccountRequestSchema.parse(request)).toEqual(request),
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

  test.each(['standard', 'large', 'xlarge'])(
    'accepts the text size "%s"',
    (textSize) => {
      expect(updateAccountRequestSchema.safeParse({ textSize }).success).toBe(true)
    },
  )

  test.each([
    ['name', ''],
    ['name', '   '],
    ['name', 'x'.repeat(101)],
    ['language', 'de'],
    ['language', ''],
    ['theme', 'blue'],
    ['theme', 'Dark'],
    ['textSize', 'huge'],
    ['textSize', '112'],
    ['highContrast', 'yes'],
    ['underlineLinks', 1],
    ['reduceMotion', null],
  ])('rejects %s "%s"', (field, value) => {
    const result = updateAccountRequestSchema.safeParse({ [field]: value })

    expect(result.success).toBe(false)
  })

  test.each([{}, { email: 'grace@example.com' }, { name: undefined }])(
    'rejects the request %o without any of the fields',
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

describe('setAvatarRequestSchema', () => {
  const fileId = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

  test('accepts the id of a file and drops other fields', () => {
    expect(setAvatarRequestSchema.parse({ fileId, name: 'Ada' })).toEqual({ fileId })
  })

  test.each([{}, { fileId: 'me' }, { fileId: null }])('rejects %j', (body) => {
    expect(setAvatarRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('deleteAccountRequestSchema', () => {
  test('takes the current password', () => {
    const body = { currentPassword: 'long password 123' }

    expect(deleteAccountRequestSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['no password', {}],
    ['an empty password', { currentPassword: '' }],
  ])('rejects %s', (_label, body) => {
    expect(deleteAccountRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('ownedWorkspacesDetailsSchema', () => {
  test('lists the workspaces by slug and name', () => {
    const details = { workspaces: [{ slug: 'web', name: 'Web' }] }

    expect(ownedWorkspacesDetailsSchema.parse(details)).toEqual(details)
  })

  test.each([
    ['no list', {}],
    ['a workspace without a name', { workspaces: [{ slug: 'web' }] }],
  ])('rejects %s', (_label, details) => {
    expect(ownedWorkspacesDetailsSchema.safeParse(details).success).toBe(false)
  })
})
