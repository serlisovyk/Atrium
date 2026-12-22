import { describe, expect, test } from 'vitest'
import { toTemporaryKey } from '@common/storage'

const TEMPORARY_KEY_PATTERN =
  /^tmp\/[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/

describe('toTemporaryKey', () => {
  test('puts a uuid under tmp/', () => {
    expect(toTemporaryKey()).toMatch(TEMPORARY_KEY_PATTERN)
  })

  test('never gives the same key twice', () => {
    expect(toTemporaryKey()).not.toBe(toTemporaryKey())
  })
})
