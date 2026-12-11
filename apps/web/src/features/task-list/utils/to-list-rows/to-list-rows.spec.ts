import { describe, expect, test } from 'vitest'
import { BUG_LABEL, DOCS_LABEL, LABELS } from '@features/labels/testing'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import { SECOND_SPRINT, SPRINTS } from '@features/sprints/testing'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  STATUSES,
  TODO_STATUS,
} from '@features/tasks/testing'
import { toListRows } from './to-list-rows'

const MEMBERS = [OWNER_MEMBER, REGULAR_MEMBER]

const NOW = new Date(2026, 11, 9)

const LOOKUPS = { statuses: STATUSES, members: MEMBERS, labels: [], sprints: [] }

describe('toListRows', () => {
  test('keeps the order of the tasks and finds the status and the assignee', () => {
    const rows = toListRows([FOOTER_TASK, CONTACT_TASK], LOOKUPS, NOW)

    expect(rows.map(({ task }) => task.key)).toEqual(['WEB-1', 'WEB-2'])
    expect(rows[0]?.status).toBe(TODO_STATUS)
    expect(rows[0]?.assignee).toBe(REGULAR_MEMBER)
    expect(rows[1]?.assignee).toBeUndefined()
  })

  test('finds the labels of a task in the order of its ids and skips unknown ones', () => {
    const task = {
      ...FOOTER_TASK,
      labelIds: [
        DOCS_LABEL.id,
        'c0000000-0000-4000-8000-0000000000ff',
        BUG_LABEL.id,
      ],
    }

    const [row] = toListRows([task], { ...LOOKUPS, labels: LABELS }, NOW)

    expect(row?.labels).toEqual([DOCS_LABEL, BUG_LABEL])
  })

  test('finds the sprint of a task', () => {
    const inSprint = { ...FOOTER_TASK, sprintId: SECOND_SPRINT.id }

    const rows = toListRows(
      [inSprint, CONTACT_TASK],
      { ...LOOKUPS, sprints: SPRINTS },
      NOW,
    )

    expect(rows[0]?.sprint).toBe(SECOND_SPRINT)
    expect(rows[1]?.sprint).toBeUndefined()
  })

  test('marks an open task past its due date as overdue', () => {
    const late = { ...FOOTER_TASK, dueDate: '2026-12-08' }
    const closed = { ...late, closedAt: '2026-12-08T10:00:00.000Z' }

    const rows = toListRows([late, closed, CONTACT_TASK], LOOKUPS, NOW)

    expect(rows.map(({ isOverdue }) => isOverdue)).toEqual([true, false, false])
  })
})
