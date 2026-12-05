import { describe, expect, test } from 'vitest'
import { memberParamsSchema } from './member-params.schema'

const USER_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

describe('memberParamsSchema', () => {
  test('accepts a uuid', () => {
    expect(memberParamsSchema.parse({ userId: USER_ID })).toEqual({
      userId: USER_ID,
    })
  })

  test.each([['me'], ['123'], [''], ['f3d6bd39-0b1f-4f5c-8a23']])(
    'rejects the user id %j',
    (userId) => {
      expect(memberParamsSchema.safeParse({ userId }).success).toBe(false)
    },
  )

  test('rejects a missing user id', () => {
    expect(memberParamsSchema.safeParse({}).success).toBe(false)
  })
})
