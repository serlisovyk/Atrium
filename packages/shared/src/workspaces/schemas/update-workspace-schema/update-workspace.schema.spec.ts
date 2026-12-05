import { describe, expect, test } from 'vitest'
import { updateWorkspaceRequestSchema } from './update-workspace.schema'

describe('updateWorkspaceRequestSchema', () => {
  test('accepts a name alone', () => {
    expect(updateWorkspaceRequestSchema.parse({ name: 'Team' })).toEqual({
      name: 'Team',
    })
  })

  test('accepts a slug alone', () => {
    expect(updateWorkspaceRequestSchema.parse({ slug: 'my-team' })).toEqual({
      slug: 'my-team',
    })
  })

  test('accepts a name with a slug', () => {
    const request = { name: 'Team', slug: 'my-team' }

    expect(updateWorkspaceRequestSchema.parse(request)).toEqual(request)
  })

  test('trims the name', () => {
    expect(updateWorkspaceRequestSchema.parse({ name: '  Team  ' }).name).toBe(
      'Team',
    )
  })

  test('rejects an empty request', () => {
    expect(updateWorkspaceRequestSchema.safeParse({}).success).toBe(false)
  })

  test.each([
    ['an empty name', { name: '' }],
    ['a name over 100 characters', { name: 'n'.repeat(101) }],
    ['a slug that breaks the format', { slug: 'My Team' }],
    ['a slug of 2 characters', { slug: 'ab' }],
  ])('rejects %s', (_label, request) => {
    expect(updateWorkspaceRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = updateWorkspaceRequestSchema.parse({
      name: 'Team',
      id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
      role: 'owner',
    })

    expect(Object.keys(parsed)).toEqual(['name'])
  })
})
