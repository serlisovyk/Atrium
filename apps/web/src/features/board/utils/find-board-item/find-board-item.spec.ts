import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER } from '@features/members/testing'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  STATUSES,
  TODO_STATUS,
} from '@features/tasks/testing'
import { groupBoard } from '../group-board'
import { findBoardItem } from './find-board-item'

const COLUMNS = groupBoard(
  STATUSES,
  [FOOTER_TASK, CONTACT_TASK],
  [OWNER_MEMBER],
  [],
  new Date(2026, 11, 9),
)

describe('findBoardItem', () => {
  test('names a card with its column and its place in it', () => {
    expect(findBoardItem(COLUMNS, CONTACT_TASK.id)).toEqual({
      title: 'Write the contact page',
      statusName: 'To do',
      position: 2,
      total: 2,
    })
  })

  test('names a column with its place among the columns', () => {
    expect(findBoardItem(COLUMNS, TODO_STATUS.id)).toEqual({
      title: 'To do',
      statusName: undefined,
      position: 2,
      total: 4,
    })
  })

  test('finds nothing for an id that is not on the board', () => {
    expect(
      findBoardItem(COLUMNS, 'c0000000-0000-4000-8000-000000000001'),
    ).toBeUndefined()
  })
})
