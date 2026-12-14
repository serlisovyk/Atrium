import { afterEach, expect, test } from 'vitest'
import { getDraftKey } from '../get-draft-key'
import { writeDraft } from '../write-draft'
import { removeAllDrafts } from './remove-all-drafts'

afterEach(() => localStorage.clear())

test('removeAllDrafts removes the drafts of every user and keeps the other keys', () => {
  writeDraft(getDraftKey('user-1', 'task-1.comment'), 'Hello')
  writeDraft(getDraftKey('user-2', 'task-2.description'), 'Hello')
  localStorage.setItem('atrium.theme', 'dark')

  removeAllDrafts()

  expect(Object.keys(localStorage)).toEqual(['atrium.theme'])
})
