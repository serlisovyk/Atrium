import { describe, expect, test } from 'vitest'
import { toNameKey } from '@shared/utils'

describe('toNameKey', () => {
  test('lowercases a name', () => {
    expect(toNameKey('Bug Report')).toBe('bug report')
  })
})
