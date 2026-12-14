import { expect, test } from 'vitest'
import { getDraftKey } from './get-draft-key'

test('getDraftKey puts the user before the name of the draft', () => {
  expect(getDraftKey('user-1', 'task-1.comment')).toBe(
    'atrium.draft.user-1.task-1.comment',
  )
})
