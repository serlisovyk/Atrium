import { describe, expect, test } from 'vitest'
import { TASK_EVENT_TYPE } from '../constants'
import {
  taskEventChangeSchema,
  taskEventSchema,
  taskEventTypeSchema,
} from './task-event.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000002'

const ROW = {
  id: ID,
  taskId: OTHER_ID,
  actorId: OTHER_ID,
  createdAt: '2026-12-08T10:00:00.000Z',
}

const CHANGES = [
  { type: 'created', before: null, after: null },
  {
    type: 'status_changed',
    before: { statusId: ID, category: 'unstarted' },
    after: { statusId: OTHER_ID, category: 'done' },
  },
  {
    type: 'assignee_changed',
    before: { assigneeId: null },
    after: { assigneeId: OTHER_ID },
  },
  {
    type: 'priority_changed',
    before: { priority: 'none' },
    after: { priority: 'urgent' },
  },
  {
    type: 'due_date_changed',
    before: { dueDate: null },
    after: { dueDate: '2026-12-31' },
  },
  {
    type: 'estimate_changed',
    before: { estimateMinutes: 90 },
    after: { estimateMinutes: null },
  },
  {
    type: 'parent_changed',
    before: { parentId: null },
    after: { parentId: ID },
  },
  {
    type: 'title_changed',
    before: { title: 'Old' },
    after: { title: 'New' },
  },
  { type: 'description_changed', before: null, after: null },
  {
    type: 'labels_changed',
    before: { labelIds: [ID] },
    after: { labelIds: [ID, OTHER_ID] },
  },
  {
    type: 'points_changed',
    before: { points: null },
    after: { points: 8 },
  },
  {
    type: 'sprint_changed',
    before: { sprintId: null },
    after: { sprintId: ID },
  },
  {
    type: 'link_added',
    before: null,
    after: { linkType: 'blocks', group: 'blocks', taskId: ID },
  },
  {
    type: 'link_removed',
    before: { linkType: 'relates', group: 'relates', taskId: ID },
    after: null,
  },
  { type: 'attachment_added', before: null, after: { name: 'a.pdf' } },
  { type: 'attachment_removed', before: { name: 'a.pdf' }, after: null },
  { type: 'deleted', before: null, after: null },
  { type: 'restored', before: null, after: null },
]

const LINKED = { linkType: 'blocks', group: 'blocks', taskId: ID }

describe('taskEventTypeSchema', () => {
  test('accepts every kind and nothing else', () => {
    expect(Object.values(TASK_EVENT_TYPE)).toEqual(CHANGES.map(({ type }) => type))
    expect(taskEventTypeSchema.safeParse('status_changed').success).toBe(true)
    expect(taskEventTypeSchema.safeParse('label_added').success).toBe(false)
  })
})

describe('taskEventChangeSchema', () => {
  test.each(CHANGES)('accepts the shape of $type', (change) => {
    expect(taskEventChangeSchema.parse(change)).toEqual(change)
  })

  test.each([
    ['a status without its category', 'status_changed', { statusId: ID }],
    ['an assignee that is not an id', 'assignee_changed', { assigneeId: 'ada' }],
    ['an unknown priority', 'priority_changed', { priority: 'critical' }],
    ['a due date with a time', 'due_date_changed', { dueDate: '2026-12-31T10:00Z' }],
    ['a fractional estimate', 'estimate_changed', { estimateMinutes: 1.5 }],
    ['a bare title', 'title_changed', 'New'],
    ['label ids that are not uuids', 'labels_changed', { labelIds: ['bug'] }],
    ['a null set of labels', 'labels_changed', { labelIds: null }],
  ])('rejects %s', (_label, type, value) => {
    expect(
      taskEventChangeSchema.safeParse({ type, before: value, after: value }).success,
    ).toBe(false)
  })

  test.each([
    ['a link added with a before', 'link_added', LINKED, LINKED],
    ['a link removed without its before', 'link_removed', null, null],
    ['a link of an unknown type', 'link_added', null, { ...LINKED, linkType: 'x' }],
    ['a link of an unknown group', 'link_added', null, { ...LINKED, group: 'x' }],
  ])('rejects %s', (_label, type, before, after) => {
    expect(taskEventChangeSchema.safeParse({ type, before, after }).success).toBe(
      false,
    )
  })

  test('rejects values where the kind has none', () => {
    const change = { type: 'description_changed', before: 'a', after: 'b' }

    expect(taskEventChangeSchema.safeParse(change).success).toBe(false)
  })

  test('rejects a kind with the shape of another', () => {
    const change = {
      type: 'priority_changed',
      before: { assigneeId: null },
      after: { assigneeId: ID },
    }

    expect(taskEventChangeSchema.safeParse(change).success).toBe(false)
  })
})

describe('taskEventSchema', () => {
  test('adds the id, the task, the actor and the time to a change', () => {
    const [, status] = CHANGES

    expect(taskEventSchema.parse({ ...ROW, ...status })).toEqual({
      ...ROW,
      ...status,
    })
  })

  test.each(['id', 'taskId', 'actorId', 'createdAt'])('requires %s', (field) => {
    const event = { ...ROW, ...CHANGES[0] }

    expect(taskEventSchema.safeParse({ ...event, [field]: undefined }).success).toBe(
      false,
    )
  })
})
