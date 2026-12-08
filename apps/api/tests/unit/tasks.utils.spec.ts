import { describe, expect, test } from 'vitest'
import { toTaskChanges, toTaskSnapshot } from '@modules/tasks/tasks.utils'

const STATUS_ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_STATUS_ID = '0195d6c0-0000-7000-8000-000000000002'

const USER_ID = '0195d6c0-0000-7000-8000-000000000003'

const SNAPSHOT = {
  title: 'Plan',
  description: 'Text',
  statusId: STATUS_ID,
  category: 'unstarted',
  assigneeId: null,
  dueDate: null,
  estimateMinutes: null,
  priority: 'none',
  parentId: null,
} as const

describe('toTaskSnapshot', () => {
  test('turns the due date into a calendar date and keeps the category', () => {
    const row = {
      title: 'Plan',
      description: '',
      statusId: STATUS_ID,
      assigneeId: USER_ID,
      dueDate: new Date('2026-12-31T00:00:00.000Z'),
      estimateMinutes: 90,
      priority: 'high',
      parentId: null,
    } as const

    expect(toTaskSnapshot(row, 'done')).toEqual({
      ...row,
      dueDate: '2026-12-31',
      category: 'done',
    })
  })

  test('keeps an empty due date empty', () => {
    const snapshot = toTaskSnapshot({ ...SNAPSHOT, dueDate: null }, 'started')

    expect(snapshot.dueDate).toBeNull()
  })
})

describe('toTaskChanges', () => {
  test('is empty when nothing changed', () => {
    expect(toTaskChanges(SNAPSHOT, { ...SNAPSHOT })).toEqual([])
  })

  test.each([
    [
      'status_changed',
      { statusId: OTHER_STATUS_ID, category: 'done' },
      { statusId: STATUS_ID, category: 'unstarted' },
      { statusId: OTHER_STATUS_ID, category: 'done' },
    ],
    [
      'assignee_changed',
      { assigneeId: USER_ID },
      { assigneeId: null },
      { assigneeId: USER_ID },
    ],
    [
      'priority_changed',
      { priority: 'urgent' },
      { priority: 'none' },
      { priority: 'urgent' },
    ],
    [
      'due_date_changed',
      { dueDate: '2026-12-31' },
      { dueDate: null },
      { dueDate: '2026-12-31' },
    ],
    [
      'estimate_changed',
      { estimateMinutes: 45 },
      { estimateMinutes: null },
      { estimateMinutes: 45 },
    ],
    [
      'parent_changed',
      { parentId: OTHER_STATUS_ID },
      { parentId: null },
      { parentId: OTHER_STATUS_ID },
    ],
    ['title_changed', { title: 'Renamed' }, { title: 'Plan' }, { title: 'Renamed' }],
  ] as const)('writes one %s event', (type, changes, before, after) => {
    expect(toTaskChanges(SNAPSHOT, { ...SNAPSHOT, ...changes })).toEqual([
      { type, before, after },
    ])
  })

  test('writes the description event without the text', () => {
    expect(toTaskChanges(SNAPSHOT, { ...SNAPSHOT, description: 'New' })).toEqual([
      { type: 'description_changed', before: null, after: null },
    ])
  })

  test('writes a status event when only the status differs but the category does not', () => {
    const changes = toTaskChanges(SNAPSHOT, {
      ...SNAPSHOT,
      statusId: OTHER_STATUS_ID,
    })

    expect(changes).toEqual([
      {
        type: 'status_changed',
        before: { statusId: STATUS_ID, category: 'unstarted' },
        after: { statusId: OTHER_STATUS_ID, category: 'unstarted' },
      },
    ])
  })

  test('writes one event for each changed field, in a fixed order', () => {
    const changes = toTaskChanges(SNAPSHOT, {
      ...SNAPSHOT,
      title: 'Renamed',
      description: 'New',
      priority: 'high',
      assigneeId: USER_ID,
      statusId: OTHER_STATUS_ID,
    })

    expect(changes.map(({ type }) => type)).toEqual([
      'status_changed',
      'assignee_changed',
      'priority_changed',
      'title_changed',
      'description_changed',
    ])
  })

  test('puts the changes of a field to null and back as events', () => {
    const set = { ...SNAPSHOT, assigneeId: USER_ID, estimateMinutes: 30 }

    expect(toTaskChanges(set, SNAPSHOT).map(({ type }) => type)).toEqual([
      'assignee_changed',
      'estimate_changed',
    ])
  })
})
