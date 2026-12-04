import { describe, expect, test } from 'vitest'
import { healthResponseSchema } from './health.schema'

describe('healthResponseSchema', () => {
  test('accepts the healthy payload', () => {
    const payload = { status: 'ok', database: 'up' }

    expect(healthResponseSchema.parse(payload)).toEqual(payload)
  })

  test('rejects an unknown database state', () => {
    const result = healthResponseSchema.safeParse({ status: 'ok', database: 'down' })

    expect(result.success).toBe(false)
  })

  test('rejects a payload without the database state', () => {
    const result = healthResponseSchema.safeParse({ status: 'ok' })

    expect(result.success).toBe(false)
  })
})
