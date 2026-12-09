import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER } from '@features/members/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  MENU_TASK,
  STATUSES,
  SUBTASK,
  TODO_STATUS,
} from '@features/tasks/testing'
import { groupBoard } from '../group-board'
import { getPlacement } from './get-placement'

const COLUMNS = groupBoard(
  STATUSES,
  [FOOTER_TASK, CONTACT_TASK, SUBTASK, MENU_TASK],
  [OWNER_MEMBER],
  [],
  new Date(2026, 11, 9),
)

describe('getPlacement', () => {
  test('moves a card down inside its column to the place of the card it is over', () => {
    expect(getPlacement(COLUMNS, FOOTER_TASK.id, CONTACT_TASK.id, false)).toEqual({
      taskId: FOOTER_TASK.id,
      statusId: TODO_STATUS.id,
      beforeId: CONTACT_TASK.id,
      afterId: SUBTASK.id,
    })
  })

  test('moves a card up inside its column to the place of the card it is over', () => {
    expect(getPlacement(COLUMNS, SUBTASK.id, FOOTER_TASK.id, false)).toEqual({
      taskId: SUBTASK.id,
      statusId: TODO_STATUS.id,
      beforeId: null,
      afterId: FOOTER_TASK.id,
    })
  })

  test('puts a card above the card it is over in another column', () => {
    expect(getPlacement(COLUMNS, FOOTER_TASK.id, MENU_TASK.id, false)).toEqual({
      taskId: FOOTER_TASK.id,
      statusId: IN_PROGRESS_STATUS.id,
      beforeId: null,
      afterId: MENU_TASK.id,
    })
  })

  test('puts a card below the card it is over in another column when it is dragged below it', () => {
    expect(getPlacement(COLUMNS, FOOTER_TASK.id, MENU_TASK.id, true)).toEqual({
      taskId: FOOTER_TASK.id,
      statusId: IN_PROGRESS_STATUS.id,
      beforeId: MENU_TASK.id,
      afterId: null,
    })
  })

  test('puts a card in an empty column it is over', () => {
    expect(getPlacement(COLUMNS, FOOTER_TASK.id, DONE_STATUS.id, false)).toEqual({
      taskId: FOOTER_TASK.id,
      statusId: DONE_STATUS.id,
      beforeId: null,
      afterId: null,
    })
  })

  test('puts a card last in another column it is over by its gap', () => {
    expect(
      getPlacement(COLUMNS, FOOTER_TASK.id, IN_PROGRESS_STATUS.id, false),
    ).toEqual({
      taskId: FOOTER_TASK.id,
      statusId: IN_PROGRESS_STATUS.id,
      beforeId: MENU_TASK.id,
      afterId: null,
    })
  })

  test('keeps the place of a card that is over its own column', () => {
    expect(
      getPlacement(COLUMNS, FOOTER_TASK.id, TODO_STATUS.id, false),
    ).toBeUndefined()
  })

  test('keeps the neighbours of a card that is over itself', () => {
    expect(getPlacement(COLUMNS, FOOTER_TASK.id, FOOTER_TASK.id, false)).toEqual({
      taskId: FOOTER_TASK.id,
      statusId: TODO_STATUS.id,
      beforeId: null,
      afterId: CONTACT_TASK.id,
    })
  })

  test('knows nothing about a place that is not on the board', () => {
    expect(
      getPlacement(
        COLUMNS,
        FOOTER_TASK.id,
        'c0000000-0000-4000-8000-000000000001',
        false,
      ),
    ).toBeUndefined()
  })
})
