import { afterEach, expect, test } from 'vitest'
import { recordCommandUse } from '../record-command-use'
import { removeAllCommandUsage } from './remove-all-command-usage'

afterEach(() => localStorage.clear())

test('removeAllCommandUsage removes the counts of every user and keeps the other keys', () => {
  recordCommandUse('user-1', 'theme')
  recordCommandUse('user-2', 'theme')
  localStorage.setItem('atrium.theme', 'dark')

  removeAllCommandUsage()

  expect(Object.keys(localStorage)).toEqual(['atrium.theme'])
})
