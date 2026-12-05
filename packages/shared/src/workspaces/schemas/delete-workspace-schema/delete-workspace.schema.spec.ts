import { describe, expect, test } from 'vitest'
import { deleteWorkspaceRequestSchema } from './delete-workspace.schema'

describe('deleteWorkspaceRequestSchema', () => {
  test('accepts the confirmation name', () => {
    expect(deleteWorkspaceRequestSchema.parse({ name: 'Team' })).toEqual({
      name: 'Team',
    })
  })

  test('trims the name', () => {
    expect(deleteWorkspaceRequestSchema.parse({ name: '  Team  ' }).name).toBe(
      'Team',
    )
  })

  test.each([
    ['empty', { name: '' }],
    ['missing', {}],
    ['of the wrong type', { name: 1 }],
    ['over 100 characters', { name: 'n'.repeat(101) }],
  ])('rejects a name that is %s', (_label, request) => {
    expect(deleteWorkspaceRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = deleteWorkspaceRequestSchema.parse({ name: 'Team', id: 'x' })

    expect(Object.keys(parsed)).toEqual(['name'])
  })
})
