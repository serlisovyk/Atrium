import { describe, expect, test } from 'vitest'
import { createWorkspaceRequestSchema } from './create-workspace.schema'

describe('createWorkspaceRequestSchema', () => {
  test('accepts a name alone', () => {
    expect(createWorkspaceRequestSchema.parse({ name: 'Мій простір' })).toEqual({
      name: 'Мій простір',
    })
  })

  test('accepts a name with a slug', () => {
    const request = { name: 'Team', slug: 'my-team' }

    expect(createWorkspaceRequestSchema.parse(request)).toEqual(request)
  })

  test('trims the name', () => {
    const parsed = createWorkspaceRequestSchema.parse({ name: '  Team  ' })

    expect(parsed.name).toBe('Team')
  })

  test.each([
    ['empty', ''],
    ['only spaces', '   '],
    ['over 100 characters', 'n'.repeat(101)],
  ])('rejects a name that is %s', (_label, name) => {
    expect(createWorkspaceRequestSchema.safeParse({ name }).success).toBe(false)
  })

  test('accepts a name of 100 characters', () => {
    const request = { name: 'n'.repeat(100) }

    expect(createWorkspaceRequestSchema.safeParse(request).success).toBe(true)
  })

  test('rejects a request without a name', () => {
    expect(createWorkspaceRequestSchema.safeParse({}).success).toBe(false)
  })

  test('rejects a slug that breaks the format', () => {
    const request = { name: 'Team', slug: 'My Team' }

    expect(createWorkspaceRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createWorkspaceRequestSchema.parse({
      name: 'Team',
      id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
      role: 'owner',
    })

    expect(Object.keys(parsed)).toEqual(['name'])
  })
})
