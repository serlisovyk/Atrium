import { describe, expect, test } from 'vitest'
import {
  BACKLOG_STATUS,
  DONE_STATUS,
  IN_PROGRESS_STATUS,
  STATUSES,
  TODO_STATUS,
} from '@features/tasks/testing'
import { moveStatusAfter } from './move-status-after'

function namesOf(statuses: readonly { name: string }[]) {
  return statuses.map(({ name }) => name)
}

describe('moveStatusAfter', () => {
  test('puts a status right after the one it is told to follow', () => {
    const moved = moveStatusAfter(STATUSES, BACKLOG_STATUS.id, IN_PROGRESS_STATUS.id)

    expect(namesOf(moved)).toEqual(['To do', 'In progress', 'Backlog', 'Done'])
  })

  test('puts a status first when it follows nobody', () => {
    const moved = moveStatusAfter(STATUSES, DONE_STATUS.id, null)

    expect(namesOf(moved)).toEqual(['Done', 'Backlog', 'To do', 'In progress'])
  })

  test('keeps the order for a status that is not there', () => {
    const moved = moveStatusAfter(
      STATUSES,
      'c0000000-0000-4000-8000-000000000001',
      TODO_STATUS.id,
    )

    expect(moved).toEqual(STATUSES)
  })

  test('does not change the list it was given', () => {
    moveStatusAfter(STATUSES, BACKLOG_STATUS.id, DONE_STATUS.id)

    expect(namesOf(STATUSES)).toEqual(['Backlog', 'To do', 'In progress', 'Done'])
  })
})
