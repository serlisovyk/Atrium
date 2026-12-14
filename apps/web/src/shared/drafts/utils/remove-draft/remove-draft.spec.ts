import { afterEach, expect, test } from 'vitest'
import { writeDraft } from '../write-draft'
import { removeDraft } from './remove-draft'

afterEach(() => localStorage.clear())

test('removeDraft removes only its own draft', () => {
  writeDraft('one', 'Hello')
  writeDraft('two', 'Hello')

  removeDraft('one')

  expect(localStorage.getItem('one')).toBeNull()
  expect(localStorage.getItem('two')).not.toBeNull()
})
