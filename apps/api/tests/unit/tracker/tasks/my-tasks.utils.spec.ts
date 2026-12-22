import { describe, expect, test } from 'vitest'
import type { MyTask, StatusCategory, TaskPriority } from '@atrium/shared'
import { sortMyTasks } from '@modules/tracker/tasks/my/my-tasks.utils'
import { PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'

const ID = UNKNOWN_ID

interface Seed {
  key?: string
  number?: number
  category?: StatusCategory
  dueDate?: string | null
  priority?: TaskPriority
}

function row(seed: Seed = {}): MyTask {
  const { key = PROJECT_KEY, number = 1 } = seed

  return {
    task: {
      id: ID,
      number,
      key: `${key}-${number}`,
      isBlocked: false,
      attachmentCount: 0,
      title: '',
      description: '',
      statusId: ID,
      assigneeId: ID,
      creatorId: ID,
      dueDate: seed.dueDate ?? null,
      estimateMinutes: null,
      spentMinutes: 0,
      spentWithSubtasksMinutes: 0,
      points: null,
      sprintId: null,
      priority: seed.priority ?? 'none',
      parentId: null,
      parentKey: null,
      subtaskProgress: { done: 0, total: 0 },
      labelIds: [],
      closedAt: null,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    project: { key, name: key },
    status: {
      id: ID,
      name: 'S',
      color: 'gray',
      category: seed.category ?? 'started',
    },
  }
}

function keysOf(rows: MyTask[]) {
  return sortMyTasks(rows).map(({ task }) => task.key)
}

describe('sortMyTasks', () => {
  test('puts the categories in the order of the work', () => {
    const rows = [
      row({ number: 1, category: 'canceled' }),
      row({ number: 2, category: 'backlog' }),
      row({ number: 3, category: 'done' }),
      row({ number: 4, category: 'started' }),
      row({ number: 5, category: 'unstarted' }),
    ]

    expect(keysOf(rows)).toEqual(['WEB-4', 'WEB-5', 'WEB-2', 'WEB-3', 'WEB-1'])
  })

  test('puts the earliest deadline first and tasks without one last', () => {
    const rows = [
      row({ number: 1, dueDate: null }),
      row({ number: 2, dueDate: '2026-12-20' }),
      row({ number: 3, dueDate: '2026-12-12' }),
    ]

    expect(keysOf(rows)).toEqual(['WEB-3', 'WEB-2', 'WEB-1'])
  })

  test('puts the more urgent priority first on the same deadline', () => {
    const rows = [
      row({ number: 1, priority: 'low' }),
      row({ number: 2, priority: 'urgent' }),
      row({ number: 3, priority: 'none' }),
      row({ number: 4, priority: 'high' }),
    ]

    expect(keysOf(rows)).toEqual(['WEB-2', 'WEB-4', 'WEB-1', 'WEB-3'])
  })

  test('puts the deadline before the priority', () => {
    const rows = [
      row({ number: 1, priority: 'urgent', dueDate: '2026-12-20' }),
      row({ number: 2, priority: 'none', dueDate: '2026-12-12' }),
    ]

    expect(keysOf(rows)).toEqual(['WEB-2', 'WEB-1'])
  })

  test('puts the category before the deadline', () => {
    const rows = [
      row({ number: 1, category: 'done', dueDate: '2026-12-01' }),
      row({ number: 2, category: 'started', dueDate: null }),
    ]

    expect(keysOf(rows)).toEqual(['WEB-2', 'WEB-1'])
  })

  test('ends ties with the project key and the task number', () => {
    const rows = [
      row({ key: PROJECT_KEY, number: 10 }),
      row({ key: 'DIP', number: 2 }),
      row({ key: PROJECT_KEY, number: 2 }),
    ]

    expect(keysOf(rows)).toEqual(['DIP-2', 'WEB-2', 'WEB-10'])
  })

  test('does not change the list it is given', () => {
    const rows = [row({ number: 2 }), row({ number: 1 })]

    sortMyTasks(rows)

    expect(rows.map(({ task }) => task.number)).toEqual([2, 1])
  })
})
