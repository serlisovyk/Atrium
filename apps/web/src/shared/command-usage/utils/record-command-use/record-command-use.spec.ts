import { afterEach, describe, expect, test } from 'vitest'
import { getCommandUsageKey } from '../get-command-usage-key'
import { readCommandUsage } from '../read-command-usage'
import { recordCommandUse } from './record-command-use'

const USER_ID = 'user-1'

describe('recordCommandUse', () => {
  afterEach(() => localStorage.clear())

  test('counts the runs of a command under the key of the user', () => {
    recordCommandUse(USER_ID, 'theme')
    recordCommandUse(USER_ID, 'theme')
    recordCommandUse(USER_ID, 'signOut')

    expect(getCommandUsageKey(USER_ID)).toBe(`atrium.commands.${USER_ID}`)
    expect(readCommandUsage(USER_ID)).toEqual({ theme: 2, signOut: 1 })
  })

  test('starts again over a broken stored value', () => {
    localStorage.setItem(getCommandUsageKey(USER_ID), 'broken')

    recordCommandUse(USER_ID, 'theme')

    expect(readCommandUsage(USER_ID)).toEqual({ theme: 1 })
  })

  test('leaves the counts of another user alone', () => {
    recordCommandUse('user-2', 'theme')
    recordCommandUse(USER_ID, 'language')

    expect(readCommandUsage('user-2')).toEqual({ theme: 1 })
  })
})
