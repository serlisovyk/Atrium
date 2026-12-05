import { describe, expect, test } from 'vitest'
import { inviteParamsSchema } from './invite-params.schema'

const ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

describe('inviteParamsSchema', () => {
  test('accepts a uuid', () => {
    expect(inviteParamsSchema.parse({ id: ID })).toEqual({ id: ID })
  })

  test.each([['me'], ['123'], [''], ['a1d6bd39-0b1f-4f5c-8a23']])(
    'rejects the id %j',
    (id) => {
      expect(inviteParamsSchema.safeParse({ id }).success).toBe(false)
    },
  )

  test('rejects a missing id', () => {
    expect(inviteParamsSchema.safeParse({}).success).toBe(false)
  })
})
