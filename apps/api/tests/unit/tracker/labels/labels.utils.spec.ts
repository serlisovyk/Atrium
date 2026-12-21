import { describe, expect, test } from 'vitest'
import { toOptionalNameKey } from '@modules/tracker/labels/labels.utils'

describe('toOptionalNameKey', () => {
  test('lowercases a name', () => {
    expect(toOptionalNameKey('Bug')).toBe('bug')
  })

  test('is empty without a name', () => {
    expect(toOptionalNameKey(undefined)).toBeUndefined()
  })
})
