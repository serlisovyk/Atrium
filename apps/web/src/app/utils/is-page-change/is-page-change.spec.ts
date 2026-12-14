import { describe, expect, test } from 'vitest'
import { isPageChange } from './is-page-change'

const FROM = { pathname: '/workspaces/ada-lab' }

describe('isPageChange', () => {
  test('is true when the path changed from a known location', () => {
    expect(isPageChange({ fromLocation: FROM, pathChanged: true })).toBe(true)
  })

  test('is false on the first load', () => {
    expect(isPageChange({ pathChanged: true })).toBe(false)
  })

  test('is false when only the search or the hash changed', () => {
    expect(isPageChange({ fromLocation: FROM, pathChanged: false })).toBe(false)
  })
})
