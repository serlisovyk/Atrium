import { afterEach, describe, expect, test } from 'vitest'
import { getCommandUsageKey } from '../get-command-usage-key'
import { readCommandUsage } from './read-command-usage'

const USER_ID = 'user-1'

describe('readCommandUsage', () => {
  afterEach(() => localStorage.clear())

  test('reads the stored counts', () => {
    localStorage.setItem(getCommandUsageKey(USER_ID), '{"theme":3,"signOut":1}')

    expect(readCommandUsage(USER_ID)).toEqual({ theme: 3, signOut: 1 })
  })

  test('is empty when nothing is stored', () => {
    expect(readCommandUsage(USER_ID)).toEqual({})
  })

  test('is empty for a value that is not a map of counts', () => {
    localStorage.setItem(getCommandUsageKey(USER_ID), '{"theme":"often"}')

    expect(readCommandUsage(USER_ID)).toEqual({})
  })

  test('is empty for a value that is not JSON', () => {
    localStorage.setItem(getCommandUsageKey(USER_ID), 'theme')

    expect(readCommandUsage(USER_ID)).toEqual({})
  })
})
