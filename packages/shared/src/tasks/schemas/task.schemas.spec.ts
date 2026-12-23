import { describe, expect, test } from 'vitest'
import {
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_ESTIMATE_MAX_MINUTES,
  TASK_LABELS_MAX,
  TASK_NUMBER_MAX,
  TASK_TITLE_MAX_LENGTH,
} from '../constants'
import {
  createTaskRequestSchema,
  moveTaskRequestSchema,
  subtaskProgressSchema,
  taskParamsSchema,
  taskPrioritySchema,
  taskResponseSchema,
  taskSchema,
  tasksResponseSchema,
  taskWithSavedSchema,
  taskWithWatchSchema,
  updateTaskRequestSchema,
} from './task.schemas'

const TASK_ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000001'

const TASK = {
  id: TASK_ID,
  number: 12,
  key: 'WEB-12',
  title: 'Fix the login',
  description: '',
  statusId: OTHER_ID,
  assigneeId: null,
  creatorId: OTHER_ID,
  dueDate: '2026-12-31',
  estimateMinutes: 90,
  spentMinutes: 30,
  spentWithSubtasksMinutes: 120,
  priority: 'high',
  points: 5,
  sprintId: null,
  parentId: null,
  parentKey: null,
  subtaskProgress: { done: 1, total: 3 },
  isBlocked: false,
  attachmentCount: 0,
  labelIds: [OTHER_ID],
  closedAt: null,
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
}

describe('taskPrioritySchema', () => {
  test.each(['none', 'low', 'medium', 'high', 'urgent'])(
    'accepts %s',
    (priority) => {
      expect(taskPrioritySchema.parse(priority)).toBe(priority)
    },
  )

  test.each(['normal', 'High', '', 'critical'])('rejects %s', (priority) => {
    expect(taskPrioritySchema.safeParse(priority).success).toBe(false)
  })
})

describe('subtaskProgressSchema', () => {
  test('accepts the counts of a task with and without subtasks', () => {
    expect(subtaskProgressSchema.parse({ done: 0, total: 0 })).toEqual({
      done: 0,
      total: 0,
    })
    expect(subtaskProgressSchema.parse({ done: 2, total: 5 })).toEqual({
      done: 2,
      total: 5,
    })
  })

  test.each([
    ['a negative count', { done: -1, total: 2 }],
    ['a fraction', { done: 0.5, total: 2 }],
    ['a missing total', { done: 1 }],
  ])('rejects %s', (_label, progress) => {
    expect(subtaskProgressSchema.safeParse(progress).success).toBe(false)
  })
})

describe('taskSchema', () => {
  test('accepts a task', () => {
    expect(taskSchema.parse(TASK)).toEqual(TASK)
  })

  test('accepts a creator whose account is deleted as null', () => {
    expect(taskSchema.parse({ ...TASK, creatorId: null }).creatorId).toBeNull()
  })

  test('accepts a task with an assignee, a parent and a closing time', () => {
    const task = {
      ...TASK,
      assigneeId: OTHER_ID,
      parentId: OTHER_ID,
      parentKey: 'WEB-3',
      closedAt: '2026-12-09T10:00:00.000Z',
    }

    expect(taskSchema.parse(task)).toEqual(task)
  })

  test.each([
    ['an id that is not a uuid', { id: 'one' }],
    ['a zero number', { number: 0 }],
    ['an unknown priority', { priority: 'normal' }],
    ['fractional points', { points: 2.5 }],
    ['missing points', { points: undefined }],
    ['a sprint id that is not a uuid', { sprintId: 'one' }],
    ['a missing sprint id', { sprintId: undefined }],
    ['missing spent minutes', { spentMinutes: undefined }],
    ['negative spent minutes', { spentMinutes: -1 }],
    ['fractional spent minutes', { spentWithSubtasksMinutes: 1.5 }],
    ['missing spent minutes with subtasks', { spentWithSubtasksMinutes: undefined }],
    ['a due date with a time', { dueDate: '2026-12-31T10:00:00.000Z' }],
    ['a missing progress', { subtaskProgress: undefined }],
    ['a missing parent key', { parentKey: undefined }],
    ['a parent key that is not text', { parentKey: 3 }],
    ['missing label ids', { labelIds: undefined }],
    ['label ids that are not uuids', { labelIds: ['bug'] }],
    ['a creation time that is not a date', { createdAt: 'yesterday' }],
  ])('rejects %s', (_label, change) => {
    expect(taskSchema.safeParse({ ...TASK, ...change }).success).toBe(false)
  })
})

describe('taskParamsSchema', () => {
  test('reads the number of the path as an integer', () => {
    expect(
      taskParamsSchema.parse({ slug: 'my-team', key: 'WEB', number: '12' }),
    ).toEqual({ slug: 'my-team', key: 'WEB', number: 12 })
  })

  test('accepts the largest number', () => {
    const params = { slug: 'my-team', key: 'WEB', number: `${TASK_NUMBER_MAX}` }

    expect(taskParamsSchema.parse(params).number).toBe(TASK_NUMBER_MAX)
  })

  test.each([
    ['zero', '0'],
    ['a negative number', '-1'],
    ['a fraction', '1.5'],
    ['a word', 'one'],
    ['an empty string', ''],
    ['a number over the largest', `${TASK_NUMBER_MAX + 1}`],
  ])('rejects %s as the number', (_label, number) => {
    const params = { slug: 'my-team', key: 'WEB', number }

    expect(taskParamsSchema.safeParse(params).success).toBe(false)
  })

  test('rejects a lowercase key', () => {
    const params = { slug: 'my-team', key: 'web', number: '1' }

    expect(taskParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('createTaskRequestSchema', () => {
  test('defaults every optional field', () => {
    expect(createTaskRequestSchema.parse({ title: 'Fix it' })).toEqual({
      title: 'Fix it',
      description: '',
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'none',
      points: null,
      sprintId: null,
      parentId: null,
    })
  })

  test('accepts every field', () => {
    const body = {
      title: 'Fix it',
      description: '# Steps',
      assigneeId: OTHER_ID,
      dueDate: '2026-12-31',
      estimateMinutes: 150,
      priority: 'urgent',
      points: 13,
      sprintId: OTHER_ID,
      parentId: TASK_ID,
      statusId: OTHER_ID,
      labelIds: [OTHER_ID, TASK_ID],
    }

    expect(createTaskRequestSchema.parse(body)).toEqual(body)
  })

  test('leaves the labels out when they are not sent', () => {
    expect(createTaskRequestSchema.parse({ title: 'Fix it' })).not.toHaveProperty(
      'labelIds',
    )
  })

  test.each([
    ['ids that are not uuids', ['bug']],
    ['null', null],
    ['more labels than a task may carry', Array(101).fill(OTHER_ID)],
  ])('rejects labels as %s', (_name, labelIds) => {
    expect(
      createTaskRequestSchema.safeParse({ title: 'Fix it', labelIds }).success,
    ).toBe(false)
  })

  test('leaves the status out when it is not sent', () => {
    expect(createTaskRequestSchema.parse({ title: 'Fix it' })).not.toHaveProperty(
      'statusId',
    )
  })

  test('rejects a status that is not a uuid', () => {
    expect(
      createTaskRequestSchema.safeParse({ title: 'Fix it', statusId: 'one' })
        .success,
    ).toBe(false)
  })

  test('trims the title and the description', () => {
    const parsed = createTaskRequestSchema.parse({
      title: '  Fix it  ',
      description: '  text  ',
    })

    expect(parsed).toMatchObject({ title: 'Fix it', description: 'text' })
  })

  test('accepts the longest title, description and estimate', () => {
    const result = createTaskRequestSchema.safeParse({
      title: 't'.repeat(TASK_TITLE_MAX_LENGTH),
      description: 'd'.repeat(TASK_DESCRIPTION_MAX_LENGTH),
      estimateMinutes: TASK_ESTIMATE_MAX_MINUTES,
    })

    expect(result.success).toBe(true)
  })

  test.each([
    ['a missing title', { title: undefined }],
    ['a blank title', { title: '   ' }],
    ['a title over the limit', { title: 't'.repeat(TASK_TITLE_MAX_LENGTH + 1) }],
    [
      'a description over the limit',
      { description: 'd'.repeat(TASK_DESCRIPTION_MAX_LENGTH + 1) },
    ],
    ['an assignee that is not a uuid', { assigneeId: 'one' }],
    ['a parent that is not a uuid', { parentId: 'one' }],
    ['a due date that is not a date', { dueDate: '31.12.2026' }],
    ['an impossible due date', { dueDate: '2026-02-30' }],
    ['an estimate of zero', { estimateMinutes: 0 }],
    ['an estimate that is not a multiple of 15', { estimateMinutes: 20 }],
    [
      'an estimate over 40 hours',
      { estimateMinutes: TASK_ESTIMATE_MAX_MINUTES + 15 },
    ],
    ['a fractional estimate', { estimateMinutes: 22.5 }],
    ['an unknown priority', { priority: 'normal' }],
  ])('rejects %s', (_label, change) => {
    expect(
      createTaskRequestSchema.safeParse({ title: 'Fix it', ...change }).success,
    ).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createTaskRequestSchema.parse({
      title: 'Fix it',
      id: TASK_ID,
      number: 5,
      rank: 'V',
      creatorId: OTHER_ID,
      closedAt: '2026-12-09T10:00:00.000Z',
    })

    expect(Object.keys(parsed).toSorted()).toEqual([
      'assigneeId',
      'description',
      'dueDate',
      'estimateMinutes',
      'parentId',
      'points',
      'priority',
      'sprintId',
      'title',
    ])
  })
})

describe('updateTaskRequestSchema', () => {
  test.each([
    { title: 'New title' },
    { description: '' },
    { statusId: OTHER_ID },
    { assigneeId: OTHER_ID },
    { assigneeId: null },
    { dueDate: '2026-12-31' },
    { dueDate: null },
    { estimateMinutes: 15 },
    { estimateMinutes: null },
    { priority: 'low' },
    { parentId: TASK_ID },
    { parentId: null },
    { labelIds: [OTHER_ID, TASK_ID] },
    { labelIds: [] },
    { title: 'New title', statusId: OTHER_ID, priority: 'none' },
    { title: 'New title', expectedUpdatedAt: '2026-12-21T10:00:00.123Z' },
  ])('accepts %j', (body) => {
    expect(updateTaskRequestSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['an empty body', {}],
    ['a version alone', { expectedUpdatedAt: '2026-12-21T10:00:00.123Z' }],
    [
      'a version that is not a date-time',
      { title: 'New title', expectedUpdatedAt: 'yesterday' },
    ],
    ['a null version', { title: 'New title', expectedUpdatedAt: null }],
    ['a blank title', { title: ' ' }],
    ['a status that is not a uuid', { statusId: 'one' }],
    ['a null status', { statusId: null }],
    ['a null title', { title: null }],
    ['an estimate that is not a multiple of 15', { estimateMinutes: 10 }],
    [
      'an estimate over 40 hours',
      { estimateMinutes: TASK_ESTIMATE_MAX_MINUTES + 15 },
    ],
    ['an unknown priority', { priority: 'normal' }],
    ['a due date with a time', { dueDate: '2026-12-31T10:00:00.000Z' }],
    ['label ids that are not uuids', { labelIds: ['bug'] }],
    ['null label ids', { labelIds: null }],
    [
      'more label ids than the limit',
      { labelIds: Array.from({ length: TASK_LABELS_MAX + 1 }, () => OTHER_ID) },
    ],
  ])('rejects %s', (_label, body) => {
    expect(updateTaskRequestSchema.safeParse(body).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = updateTaskRequestSchema.parse({
      title: 'New title',
      number: 5,
      creatorId: OTHER_ID,
      closedAt: null,
    })

    expect(parsed).toEqual({ title: 'New title' })
  })
})

describe('moveTaskRequestSchema', () => {
  test('takes the column and the two neighbours', () => {
    const body = { statusId: OTHER_ID, beforeId: TASK_ID, afterId: OTHER_ID }

    expect(moveTaskRequestSchema.parse(body)).toEqual(body)
  })

  test('defaults the neighbours to none', () => {
    expect(moveTaskRequestSchema.parse({ statusId: OTHER_ID })).toEqual({
      statusId: OTHER_ID,
      beforeId: null,
      afterId: null,
    })
  })

  test.each([
    ['no status', {}],
    ['a status that is not an id', { statusId: 'done' }],
    ['a neighbour that is not an id', { statusId: OTHER_ID, beforeId: 'WEB-1' }],
  ])('rejects %s', (_label, body) => {
    expect(moveTaskRequestSchema.safeParse(body).success).toBe(false)
  })

  test('drops a rank sent by the client', () => {
    expect(moveTaskRequestSchema.parse({ statusId: OTHER_ID, rank: 'V' })).toEqual({
      statusId: OTHER_ID,
      beforeId: null,
      afterId: null,
    })
  })
})

describe('the response schemas', () => {
  const CALLER = { isSaved: false, isWatching: true, watcherCount: 2 }

  test('wrap one task and a list of tasks', () => {
    expect(taskResponseSchema.parse({ task: { ...TASK, ...CALLER } })).toEqual({
      task: { ...TASK, ...CALLER },
    })
    expect(
      tasksResponseSchema.parse({ tasks: [{ ...TASK, ...CALLER }], total: 1 }),
    ).toEqual({ tasks: [{ ...TASK, ...CALLER }], total: 1 })
  })

  test('add the flags of the caller to every task answered, not to the shared one', () => {
    expect(taskResponseSchema.safeParse({ task: TASK }).success).toBe(false)
    expect(
      taskResponseSchema.safeParse({ task: { ...TASK, isSaved: false } }).success,
    ).toBe(false)
    expect(tasksResponseSchema.safeParse({ tasks: [TASK], total: 1 }).success).toBe(
      false,
    )
    expect(taskWithSavedSchema.parse({ ...TASK, isSaved: false })).toEqual({
      ...TASK,
      isSaved: false,
    })
    expect(taskSchema.parse({ ...TASK, ...CALLER })).toEqual(TASK)
  })

  test('accept an empty list', () => {
    expect(tasksResponseSchema.parse({ tasks: [], total: 0 })).toEqual({
      tasks: [],
      total: 0,
    })
  })
})

describe('taskWithWatchSchema', () => {
  const WITH_SAVED = { ...TASK, isSaved: true }

  test('adds whether the caller watches the task and how many people do', () => {
    const watched = { ...WITH_SAVED, isWatching: false, watcherCount: 0 }

    expect(taskWithWatchSchema.parse(watched)).toEqual(watched)
  })

  test.each([
    ['a missing flag', { watcherCount: 1 }],
    ['a missing count', { isWatching: true }],
    ['a flag that is not a boolean', { isWatching: 'yes', watcherCount: 1 }],
    ['a negative count', { isWatching: true, watcherCount: -1 }],
    ['a fractional count', { isWatching: true, watcherCount: 1.5 }],
  ])('rejects %s', (_label, watch) => {
    expect(taskWithWatchSchema.safeParse({ ...WITH_SAVED, ...watch }).success).toBe(
      false,
    )
  })
})

describe('the sprint of a task in a request', () => {
  test('is a uuid, or null to leave the sprint', () => {
    expect(updateTaskRequestSchema.parse({ sprintId: OTHER_ID })).toEqual({
      sprintId: OTHER_ID,
    })
    expect(updateTaskRequestSchema.parse({ sprintId: null })).toEqual({
      sprintId: null,
    })
  })

  test('is not a name or a number', () => {
    expect(updateTaskRequestSchema.safeParse({ sprintId: 'one' }).success).toBe(
      false,
    )
    expect(
      createTaskRequestSchema.safeParse({ title: 'A', sprintId: 1 }).success,
    ).toBe(false)
  })
})

describe('the points of a task', () => {
  test.each([1, 2, 3, 5, 8, 13])('accepts %i in a request', (points) => {
    expect(createTaskRequestSchema.parse({ title: 'A', points }).points).toBe(points)
    expect(updateTaskRequestSchema.parse({ points }).points).toBe(points)
  })

  test('accepts null in an update to clear them', () => {
    expect(updateTaskRequestSchema.parse({ points: null })).toEqual({ points: null })
  })

  test.each([0, 4, 6, 14, -1, 2.5, '5'])('rejects %j', (points) => {
    expect(createTaskRequestSchema.safeParse({ title: 'A', points }).success).toBe(
      false,
    )
    expect(updateTaskRequestSchema.safeParse({ points }).success).toBe(false)
  })
})
