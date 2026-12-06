import { describe, expect, test } from 'vitest'
import { healthResponseSchema } from './health.schemas'

describe('healthResponseSchema', () => {
  test('accepts the healthy payload', () => {
    const payload = { status: 'ok', timestamp: '2026-12-04T10:00:00.000Z' }

    expect(healthResponseSchema.parse(payload)).toEqual(payload)
  })

  test('rejects an unknown status', () => {
    const result = healthResponseSchema.safeParse({
      status: 'down',
      timestamp: '2026-12-04T10:00:00.000Z',
    })

    expect(result.success).toBe(false)
  })

  test('rejects a timestamp that is not an ISO date', () => {
    const result = healthResponseSchema.safeParse({
      status: 'ok',
      timestamp: 'today',
    })

    expect(result.success).toBe(false)
  })

  test('rejects a payload without the timestamp', () => {
    const result = healthResponseSchema.safeParse({ status: 'ok' })

    expect(result.success).toBe(false)
  })
})
