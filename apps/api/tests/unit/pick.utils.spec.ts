import { describe, expect, test } from 'vitest'
import { pickSent } from '@shared/utils'

describe('pickSent', () => {
  test('takes the sent value, null and an empty list included', () => {
    expect(pickSent(null, 'kept')).toBeNull()
    expect(pickSent([], ['kept'])).toEqual([])
  })

  test('falls back when nothing was sent', () => {
    expect(pickSent(undefined, 'kept')).toBe('kept')
  })
})
