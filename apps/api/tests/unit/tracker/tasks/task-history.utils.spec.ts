import { describe, expect, test } from 'vitest'
import type {
  TaskSnapshot,
  TaskSnapshotSource,
} from '@modules/tracker/tasks/history/task-history.types'
import {
  toTaskChanges,
  toTaskSnapshot,
} from '@modules/tracker/tasks/history/task-history.utils'
import { UNKNOWN_ID } from '@tests/support/constants'

const STATUS_ID = UNKNOWN_ID

const OTHER_STATUS_ID = '0195d6c0-0000-7000-8000-000000000002'

const USER_ID = '0195d6c0-0000-7000-8000-000000000003'

const FIRST_LABEL_ID = '0195d6c0-0000-7000-8000-000000000004'

const SECOND_LABEL_ID = '0195d6c0-0000-7000-8000-000000000005'

const SNAPSHOT: TaskSnapshot = {
  title: 'Plan',
  description: 'Text',
  statusId: STATUS_ID,
  category: 'unstarted',
  assigneeId: null,
  dueDate: null,
  estimateMinutes: null,
  priority: 'none',
  points: null,
  sprintId: null,
  parentId: null,
  labelIds: [],
}

describe('toTaskSnapshot', () => {
  test('turns the due date into a calendar date and keeps the category', () => {
    const row: TaskSnapshotSource = {
      title: 'Plan',
      description: '',
      statusId: STATUS_ID,
      assigneeId: USER_ID,
      dueDate: new Date('2026-12-31T00:00:00.000Z'),
      estimateMinutes: 90,
      points: 5,
      sprintId: null,
      priority: 'high',
      parentId: null,
      labels: [],
    }

    const { labels, ...fields } = row

    expect(toTaskSnapshot(row, 'done')).toEqual({
      ...fields,
      labelIds: labels,
      dueDate: '2026-12-31',
      category: 'done',
    })
  })

  test('lists the label ids in ascending order', () => {
    const snapshot = toTaskSnapshot(
      {
        ...SNAPSHOT,
        dueDate: null,
        labels: [{ labelId: SECOND_LABEL_ID }, { labelId: FIRST_LABEL_ID }],
      },
      'started',
    )

    expect(snapshot.labelIds).toEqual([FIRST_LABEL_ID, SECOND_LABEL_ID])
  })

  test('keeps an empty due date empty', () => {
    const snapshot = toTaskSnapshot(
      { ...SNAPSHOT, dueDate: null, labels: [] },
      'started',
    )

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
    ['points_changed', { points: 8 }, { points: null }, { points: 8 }],
    [
      'sprint_changed',
      { sprintId: USER_ID },
      { sprintId: null },
      { sprintId: USER_ID },
    ],
  ] as const)('writes one %s event', (type, changes, before, after) => {
    expect(toTaskChanges(SNAPSHOT, { ...SNAPSHOT, ...changes })).toEqual([
      { type, before, after },
    ])
  })

  test('writes one labels_changed event with both sets', () => {
    expect(
      toTaskChanges(
        { ...SNAPSHOT, labelIds: [FIRST_LABEL_ID] },
        { ...SNAPSHOT, labelIds: [FIRST_LABEL_ID, SECOND_LABEL_ID] },
      ),
    ).toEqual([
      {
        type: 'labels_changed',
        before: { labelIds: [FIRST_LABEL_ID] },
        after: { labelIds: [FIRST_LABEL_ID, SECOND_LABEL_ID] },
      },
    ])
  })

  test('writes no labels_changed event for the same set', () => {
    const labelIds = [FIRST_LABEL_ID, SECOND_LABEL_ID]

    expect(
      toTaskChanges(
        { ...SNAPSHOT, labelIds },
        { ...SNAPSHOT, labelIds: [...labelIds] },
      ),
    ).toEqual([])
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
      labelIds: [FIRST_LABEL_ID],
    })

    expect(changes.map(({ type }) => type)).toEqual([
      'status_changed',
      'assignee_changed',
      'priority_changed',
      'title_changed',
      'description_changed',
      'labels_changed',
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
