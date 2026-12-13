import { describe, expect, test } from 'vitest'
import type { Label, Member, Task } from '@atrium/shared'
import { BUG_LABEL, DOCS_LABEL, LABELS } from '@features/labels/testing'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  IDEA_TASK,
  MENU_TASK,
  STATUSES,
  SUBTASK,
} from '@features/tasks/testing'
import { groupBoard } from './group-board'

const MEMBERS = [OWNER_MEMBER, REGULAR_MEMBER]

const NOW = new Date(2026, 11, 9)

function cardsOf(
  index: number,
  tasks: readonly Task[],
  members: readonly Member[] = MEMBERS,
  labels: readonly Label[] = LABELS,
) {
  return groupBoard(STATUSES, tasks, members, labels, NOW)[index]?.cards ?? []
}

describe('groupBoard', () => {
  test('makes a column for every status, in the order of the statuses', () => {
    const columns = groupBoard(STATUSES, [FOOTER_TASK], MEMBERS, [], NOW)

    expect(columns.map(({ status }) => status.name)).toEqual([
      'Backlog',
      'To do',
      'In progress',
      'Done',
    ])
  })

  test('keeps an empty column', () => {
    const columns = groupBoard(STATUSES, [IDEA_TASK], MEMBERS, [], NOW)

    expect(
      columns.find(({ status }) => status.id === DONE_STATUS.id)?.cards,
    ).toEqual([])
  })

  test('puts the cards of a status in the order given', () => {
    const tasks = [CONTACT_TASK, MENU_TASK, FOOTER_TASK]

    expect(cardsOf(1, tasks).map(({ task }) => task.key)).toEqual(['WEB-2', 'WEB-1'])
    expect(cardsOf(2, tasks).map(({ task }) => task.key)).toEqual(['WEB-3'])
  })

  test('gives a card the colour of its status', () => {
    expect(cardsOf(1, [FOOTER_TASK])[0]?.statusColor).toBe('blue')
    expect(cardsOf(2, [MENU_TASK])[0]?.statusColor).toBe('yellow')
  })

  test('attaches the assignee of a card', () => {
    expect(cardsOf(1, [FOOTER_TASK])[0]?.assignee).toEqual(REGULAR_MEMBER)
  })

  test('leaves the assignee empty for an unassigned task or an unknown member', () => {
    expect(cardsOf(1, [CONTACT_TASK])[0]?.assignee).toBeUndefined()
    expect(cardsOf(1, [FOOTER_TASK], [])[0]?.assignee).toBeUndefined()
  })

  test('attaches the labels of a card in the order of its label ids', () => {
    const task = { ...FOOTER_TASK, labelIds: [DOCS_LABEL.id, BUG_LABEL.id] }

    const [card] = cardsOf(1, [task])

    expect(card?.labels).toEqual([DOCS_LABEL, BUG_LABEL])
  })

  test('skips a label id that is not in the list of labels', () => {
    const task = { ...FOOTER_TASK, labelIds: ['gone', BUG_LABEL.id] }

    const [card] = cardsOf(1, [task])

    expect(card?.labels).toEqual([BUG_LABEL])
  })

  test('gives a task without labels an empty list', () => {
    expect(cardsOf(1, [FOOTER_TASK])[0]?.labels).toEqual([])
  })

  test('attaches the key of the parent of a subtask', () => {
    const [card] = cardsOf(1, [FOOTER_TASK, SUBTASK]).filter(
      ({ task }) => task.id === SUBTASK.id,
    )

    expect(card?.parentKey).toBe('WEB-1')
  })

  test('leaves the parent key empty for a task without a parent or with one off the board', () => {
    expect(cardsOf(1, [FOOTER_TASK])[0]?.parentKey).toBeUndefined()
    expect(cardsOf(1, [SUBTASK])[0]?.parentKey).toBeUndefined()
  })

  test('marks the card of an open task with a deadline in the past', () => {
    const tasks = [
      { ...FOOTER_TASK, dueDate: '2026-12-08' },
      { ...CONTACT_TASK, dueDate: '2026-12-09' },
    ]

    expect(cardsOf(1, tasks).map(({ isOverdue }) => isOverdue)).toEqual([
      true,
      false,
    ])
  })
})
