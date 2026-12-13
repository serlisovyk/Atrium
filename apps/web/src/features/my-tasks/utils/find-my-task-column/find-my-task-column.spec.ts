import { describe, expect, test } from 'vitest'
import { MY_TASKS, STARTED_MY_TASK } from '../../testing'
import { toMyTaskBoardColumns } from '../to-my-task-board-columns'
import { findMyTaskColumn } from './find-my-task-column'

const COLUMNS = toMyTaskBoardColumns(MY_TASKS, new Date(2026, 11, 11), (key) => key)

describe('findMyTaskColumn', () => {
  test('finds a column by its own id', () => {
    expect(findMyTaskColumn(COLUMNS, 'closed')?.status.id).toBe('closed')
  })

  test('finds the column of a card by the id of the task', () => {
    expect(findMyTaskColumn(COLUMNS, STARTED_MY_TASK.task.id)?.status.id).toBe(
      'started',
    )
  })

  test('finds nothing for an unknown id', () => {
    expect(findMyTaskColumn(COLUMNS, 'nope')).toBeUndefined()
  })
})
