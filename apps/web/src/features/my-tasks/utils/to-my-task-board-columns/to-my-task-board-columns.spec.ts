import { describe, expect, test } from 'vitest'
import type { MyTask } from '@atrium/shared'
import {
  DONE_MY_TASK,
  MY_TASKS,
  OVERDUE_MY_TASK,
  STARTED_MY_TASK,
  UNSTARTED_MY_TASK,
} from '../../testing'
import { toMyTaskBoardColumns } from './to-my-task-board-columns'

const NOW = new Date(2026, 11, 11, 10)

const CANCELED_MY_TASK: MyTask = {
  ...DONE_MY_TASK,
  task: {
    ...DONE_MY_TASK.task,
    id: 'b0000000-0000-4000-8000-000000000013',
    key: 'MOB-13',
  },
  status: { ...DONE_MY_TASK.status, category: 'canceled' },
}

function columnsOf(myTasks: readonly MyTask[]) {
  return toMyTaskBoardColumns(myTasks, NOW, (labelKey) => labelKey)
}

function keysIn(myTasks: readonly MyTask[], columnId: string) {
  const column = columnsOf(myTasks).find(({ status }) => status.id === columnId)

  return column?.cards.map(({ task }) => task.key)
}

describe('toMyTaskBoardColumns', () => {
  test('gives the four columns in the order of the board, also with no tasks', () => {
    expect(columnsOf([]).map(({ status }) => status.id)).toEqual([
      'backlog',
      'unstarted',
      'started',
      'closed',
    ])
    expect(columnsOf([]).every(({ cards }) => cards.length === 0)).toBe(true)
  })

  test('names a column by its label and shows the first category as its status', () => {
    const [backlog, , , closed] = columnsOf([])

    expect(backlog?.status.name).toBe('myTasks.board.columns.backlog')
    expect(backlog?.status.category).toBe('backlog')
    expect(closed?.status.name).toBe('myTasks.board.columns.closed')
    expect(closed?.categories).toEqual(['done', 'canceled'])
  })

  test('puts every task in the column of the category of its status', () => {
    expect(keysIn(MY_TASKS, 'backlog')).toEqual(['WEB-4'])
    expect(keysIn(MY_TASKS, 'started')).toEqual(['WEB-3'])
    expect(keysIn(MY_TASKS, 'unstarted')).toEqual(['MOB-11', 'WEB-1'])
  })

  test('puts done and canceled tasks in one column', () => {
    expect(keysIn([DONE_MY_TASK, CANCELED_MY_TASK], 'closed')).toEqual([
      'MOB-12',
      'MOB-13',
    ])
  })

  test('orders a column by the deadline, then by the key', () => {
    const noDeadline = {
      ...UNSTARTED_MY_TASK,
      task: { ...UNSTARTED_MY_TASK.task, key: 'WEB-9', dueDate: null },
    }

    expect(
      keysIn([noDeadline, UNSTARTED_MY_TASK, OVERDUE_MY_TASK], 'unstarted'),
    ).toEqual(['MOB-11', 'WEB-1', 'WEB-9'])
  })

  test('gives a card its project and the overdue mark and no assignee or labels', () => {
    const [, unstarted] = columnsOf([
      OVERDUE_MY_TASK,
      UNSTARTED_MY_TASK,
      STARTED_MY_TASK,
    ])

    expect(
      unstarted?.cards.map(({ project, isOverdue }) => ({ project, isOverdue })),
    ).toEqual([
      { project: OVERDUE_MY_TASK.project, isOverdue: true },
      { project: UNSTARTED_MY_TASK.project, isOverdue: false },
    ])
    expect(
      unstarted?.cards.every(
        ({ assignee, labels }) => assignee === undefined && labels.length === 0,
      ),
    ).toBe(true)
  })

  test('gives a card the colour of its own status for the stripe', () => {
    const purpleTask: MyTask = {
      ...UNSTARTED_MY_TASK,
      status: { ...UNSTARTED_MY_TASK.status, color: 'purple' },
    }

    const [, unstarted] = columnsOf([purpleTask])

    expect(unstarted?.cards.map(({ statusColor }) => statusColor)).toEqual([
      'purple',
    ])
  })

  test('leaves out no task', () => {
    const cards = columnsOf(MY_TASKS).flatMap((column) => column.cards)

    expect(cards).toHaveLength(MY_TASKS.length)
  })
})
