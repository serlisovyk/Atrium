import { describe, expect, test } from 'vitest'
import { STATUS_CATEGORY, WORKSPACE_ROLE } from '@atrium/shared'
import { TASK_RANK_MAX_LENGTH } from '@modules/tracker/tasks/tasks.constants'
import {
  canMoveTask,
  parseTaskKey,
  planTaskMove,
  toSpentByTask,
  toParentIds,
  toTaskChanges,
  toTaskKey,
  toTaskSnapshot,
  toUpdateClosedAt,
} from '@modules/tracker/tasks/tasks.utils'

const STATUS_ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_STATUS_ID = '0195d6c0-0000-7000-8000-000000000002'

const USER_ID = '0195d6c0-0000-7000-8000-000000000003'

const FIRST_LABEL_ID = '0195d6c0-0000-7000-8000-000000000004'

const SECOND_LABEL_ID = '0195d6c0-0000-7000-8000-000000000005'

const SNAPSHOT = {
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
  labelIds: [] as string[],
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
      points: 5,
      sprintId: null,
      priority: 'high',
      parentId: null,
      labels: [] as { labelId: string }[],
    } as const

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

describe('toUpdateClosedAt', () => {
  const NOW = new Date('2026-12-11T12:00:00.000Z')

  const CLOSED_BY_OTHER = new Date('2026-12-11T11:59:00.000Z')

  const staleTask = { closedAt: null }

  const prior = { closedAt: CLOSED_BY_OTHER }

  test('keeps the time another request closed the task at, not the stale one read before the transaction', () => {
    expect(toUpdateClosedAt(STATUS_ID, STATUS_CATEGORY.DONE, prior, NOW)).toBe(
      CLOSED_BY_OTHER,
    )
    expect(toUpdateClosedAt(STATUS_ID, STATUS_CATEGORY.DONE, staleTask, NOW)).toBe(
      NOW,
    )
  })

  test('opens a closed task again when the new status is open', () => {
    expect(
      toUpdateClosedAt(STATUS_ID, STATUS_CATEGORY.STARTED, prior, NOW),
    ).toBeNull()
  })

  test('leaves the column alone when the request has no status', () => {
    expect(
      toUpdateClosedAt(undefined, STATUS_CATEGORY.DONE, prior, NOW),
    ).toBeUndefined()
  })
})

describe('toTaskKey', () => {
  test('joins the project key and the number of a task', () => {
    expect(toTaskKey('WEB', 12)).toBe('WEB-12')
  })
})

describe('parseTaskKey', () => {
  test('splits the key of a task into the project key and the number', () => {
    expect(parseTaskKey('WEB-12')).toEqual({ projectKey: 'WEB', number: 12 })
  })
})

describe('canMoveTask', () => {
  const TASK = {
    id: 'a',
    creatorId: 'owner',
    assigneeId: USER_ID,
    parentId: null,
    closedAt: null,
  }

  test.each([
    [WORKSPACE_ROLE.OWNER, 'someone', true],
    [WORKSPACE_ROLE.ADMIN, 'someone', true],
    [WORKSPACE_ROLE.MEMBER, 'someone', true],
    [WORKSPACE_ROLE.GUEST, USER_ID, true],
    [WORKSPACE_ROLE.GUEST, 'someone', false],
  ])('lets a %s (%s) move a task assigned to %s: %s', (role, userId, expected) => {
    expect(canMoveTask(role, userId, TASK)).toBe(expected)
  })

  test('does not let a guest move a task without an assignee', () => {
    const task = { ...TASK, assigneeId: null }

    expect(canMoveTask(WORKSPACE_ROLE.GUEST, USER_ID, task)).toBe(false)
  })
})

describe('planTaskMove', () => {
  const COLUMN = [
    { id: 'a', rank: 'F' },
    { id: 'b', rank: 'V' },
    { id: 'c', rank: 'k' },
  ]

  test('puts a card between its two neighbours', () => {
    const plan = planTaskMove(COLUMN, 'x', 'a', 'b')

    expect(plan?.renumbered).toEqual([])
    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'V')
  })

  test('puts a card first when only the card below is named', () => {
    const plan = planTaskMove(COLUMN, 'x', null, 'a')

    expect(plan?.rank).toSatisfy((rank: string) => rank < 'F')
  })

  test('puts a card last when neither neighbour is named', () => {
    const plan = planTaskMove(COLUMN, 'x', null, null)

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'k')
  })

  test('puts a card right after the card above when nothing is named below', () => {
    const plan = planTaskMove(COLUMN, 'x', 'a', null)

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'V')
  })

  test('puts a card right before the card below when nothing is named above', () => {
    const plan = planTaskMove(COLUMN, 'x', null, 'c')

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'V' && rank < 'k')
  })

  test('puts a card in an empty column', () => {
    const plan = planTaskMove([], 'x', null, null)

    expect(plan).toEqual({ rank: expect.any(String), renumbered: [] })
  })

  test('puts a card right after the card above when the one below is farther', () => {
    const plan = planTaskMove(COLUMN, 'x', 'a', 'c')

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'V')
  })

  test('ignores the moved card when it looks for the neighbours', () => {
    const plan = planTaskMove(COLUMN, 'b', 'a', 'c')

    expect(plan?.rank).toSatisfy((rank: string) => rank > 'F' && rank < 'k')
  })

  test('moves the only card of a column', () => {
    expect(planTaskMove([{ id: 'a', rank: 'V' }], 'a', null, null)).not.toBeNull()
  })

  test.each([
    ['a card that is not in the column above', 'x', 'nope', null],
    ['an unknown card below', 'x', null, 'nope'],
    ['the moved card above', 'a', 'a', null],
    ['the moved card below', 'a', null, 'a'],
    ['the cards in the wrong order', 'x', 'b', 'a'],
    ['the same card above and below', 'x', 'a', 'a'],
  ])('refuses %s', (_label, id, beforeId, afterId) => {
    expect(planTaskMove(COLUMN, id, beforeId, afterId)).toBeNull()
  })

  test('renumbers the column when the two neighbours share a rank', () => {
    const tied = [
      { id: 'a', rank: 'V' },
      { id: 'b', rank: 'V' },
      { id: 'c', rank: 'k' },
    ]

    const plan = planTaskMove(tied, 'x', 'a', 'b')

    const ranks = plan?.renumbered.map(({ rank }) => rank) ?? []

    expect(plan?.renumbered.map(({ id }) => id)).toEqual(['a', 'b', 'c'])
    expect(ranks).toEqual(ranks.toSorted())
    expect(new Set(ranks).size).toBe(3)
    expect(plan?.rank).toSatisfy(
      (rank: string) => rank > (ranks[0] ?? '') && rank < (ranks[1] ?? ''),
    )
  })

  test('renumbers the column when the new rank would be too long', () => {
    const long = 'V'.repeat(TASK_RANK_MAX_LENGTH)

    const crowded = [
      { id: 'a', rank: long },
      { id: 'b', rank: `${long}1` },
    ]

    const plan = planTaskMove(crowded, 'x', 'a', 'b')

    expect(plan?.renumbered).toHaveLength(2)
    expect(plan?.rank.length).toBeLessThanOrEqual(TASK_RANK_MAX_LENGTH)
  })
})

describe('toSpentByTask', () => {
  const PARENT_ID = '0195d6c0-0000-7000-8000-000000000010'

  const FIRST_SUBTASK_ID = '0195d6c0-0000-7000-8000-000000000011'

  const SECOND_SUBTASK_ID = '0195d6c0-0000-7000-8000-000000000012'

  const ALONE_ID = '0195d6c0-0000-7000-8000-000000000013'

  const SUBTASKS = [
    { id: FIRST_SUBTASK_ID, parentId: PARENT_ID },
    { id: SECOND_SUBTASK_ID, parentId: PARENT_ID },
  ]

  test('adds the entries of the subtasks to the parent only', () => {
    const sums = new Map([
      [PARENT_ID, 90],
      [FIRST_SUBTASK_ID, 30],
      [SECOND_SUBTASK_ID, 15],
    ])

    const spent = toSpentByTask([PARENT_ID, ALONE_ID], SUBTASKS, sums)

    expect(Object.fromEntries(spent)).toEqual({
      [PARENT_ID]: { spentMinutes: 90, spentWithSubtasksMinutes: 135 },
      [ALONE_ID]: { spentMinutes: 0, spentWithSubtasksMinutes: 0 },
    })
  })

  test('counts a subtask as its own and with nothing under it', () => {
    const sums = new Map([[FIRST_SUBTASK_ID, 30]])

    const spent = toSpentByTask([FIRST_SUBTASK_ID], [], sums)

    expect(spent.get(FIRST_SUBTASK_ID)).toEqual({
      spentMinutes: 30,
      spentWithSubtasksMinutes: 30,
    })
  })

  test('counts a parent that has no entries of its own', () => {
    const sums = new Map([[SECOND_SUBTASK_ID, 15]])

    const spent = toSpentByTask([PARENT_ID], SUBTASKS, sums)

    expect(spent.get(PARENT_ID)).toEqual({
      spentMinutes: 0,
      spentWithSubtasksMinutes: 15,
    })
  })
})

describe('toParentIds', () => {
  test('keeps each parent once, in order, and drops the empty ones', () => {
    expect(toParentIds(['a', null, 'b', 'a', null])).toEqual(['a', 'b'])
  })

  test('answers an empty list for no parents', () => {
    expect(toParentIds([null])).toEqual([])
  })
})
