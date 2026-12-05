import { describe, expect, test } from 'vitest'
import { transferWorkspaceRequestSchema } from './transfer-workspace.schema'

const USER_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

describe('transferWorkspaceRequestSchema', () => {
  test('accepts the id of the new owner', () => {
    expect(transferWorkspaceRequestSchema.parse({ userId: USER_ID })).toEqual({
      userId: USER_ID,
    })
  })

  test.each([
    ['not a uuid', { userId: '123' }],
    ['empty', { userId: '' }],
    ['missing', {}],
    ['of the wrong type', { userId: 1 }],
  ])('rejects a user id that is %s', (_label, request) => {
    expect(transferWorkspaceRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = transferWorkspaceRequestSchema.parse({
      userId: USER_ID,
      role: 'owner',
    })

    expect(Object.keys(parsed)).toEqual(['userId'])
  })
})
