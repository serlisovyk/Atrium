import { describe, expect, test } from 'vitest'
import { myTasksResponseSchema } from './my-tasks.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const NOW = '2026-12-11T10:00:00.000Z'

const TASK = {
  id: ID,
  number: 12,
  key: 'WEB-12',
  title: 'Draw the header',
  description: '',
  statusId: ID,
  assigneeId: ID,
  creatorId: ID,
  dueDate: '2026-12-20',
  estimateMinutes: 90,
  spentMinutes: 0,
  spentWithSubtasksMinutes: 0,
  points: 5,
  sprintId: null,
  priority: 'high',
  parentId: null,
  parentKey: null,
  subtaskProgress: { done: 0, total: 0 },
  isBlocked: false,
  attachmentCount: 0,
  labelIds: [],
  closedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const STATUS = { id: ID, name: 'In progress', color: 'blue', category: 'started' }

const ROW = { task: TASK, project: { key: 'WEB', name: 'Website' }, status: STATUS }

describe('myTasksResponseSchema', () => {
  test('holds rows of a task, its project and its status', () => {
    expect(myTasksResponseSchema.parse({ tasks: [ROW] })).toEqual({ tasks: [ROW] })
  })

  test('accepts no tasks', () => {
    expect(myTasksResponseSchema.parse({ tasks: [] })).toEqual({ tasks: [] })
  })

  test.each([
    ['no tasks field', {}],
    ['a row without a project', { tasks: [{ task: TASK, status: STATUS }] }],
    ['a row without a status', { tasks: [{ task: TASK, project: ROW.project }] }],
    [
      'a bad project key',
      { tasks: [{ ...ROW, project: { key: 'web', name: 'W' } }] },
    ],
  ])('rejects %s', (_label, body) => {
    expect(myTasksResponseSchema.safeParse(body).success).toBe(false)
  })
})
