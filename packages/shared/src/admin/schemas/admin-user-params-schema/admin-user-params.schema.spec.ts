import { describe, expect, test } from 'vitest'
import { adminUserParamsSchema } from './admin-user-params.schema'

const ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

describe('adminUserParamsSchema', () => {
  test('accepts a user id', () => {
    expect(adminUserParamsSchema.parse({ id: ID })).toEqual({ id: ID })
  })

  test.each(['42', '', 'not-a-uuid'])('rejects the id "%s"', (id) => {
    expect(adminUserParamsSchema.safeParse({ id }).success).toBe(false)
  })

  test('rejects a missing id', () => {
    expect(adminUserParamsSchema.safeParse({}).success).toBe(false)
  })
})
