import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  IDEA_TASK,
  MENU_TASK,
  STATUSES,
} from '@features/tasks/testing'
import { groupBoard } from './group-board'

const MEMBERS = [OWNER_MEMBER, REGULAR_MEMBER]

describe('groupBoard', () => {
  test('makes a column for every status, in the order of the statuses', () => {
    const columns = groupBoard(STATUSES, [FOOTER_TASK], MEMBERS)

    expect(columns.map(({ status }) => status.name)).toEqual([
      'Backlog',
      'To do',
      'In progress',
      'Done',
    ])
  })

  test('keeps an empty column', () => {
    const columns = groupBoard(STATUSES, [IDEA_TASK], MEMBERS)

    expect(
      columns.find(({ status }) => status.id === DONE_STATUS.id)?.cards,
    ).toEqual([])
  })

  test('puts the cards of a status in the order given', () => {
    const columns = groupBoard(
      STATUSES,
      [CONTACT_TASK, MENU_TASK, FOOTER_TASK],
      MEMBERS,
    )

    expect(columns[1]?.cards.map(({ task }) => task.key)).toEqual(['WEB-2', 'WEB-1'])
    expect(columns[2]?.cards.map(({ task }) => task.key)).toEqual(['WEB-3'])
  })

  test('attaches the assignee of a card', () => {
    const [card] = groupBoard(STATUSES, [FOOTER_TASK], MEMBERS)[1]?.cards ?? []

    expect(card?.assignee).toEqual(REGULAR_MEMBER)
  })

  test('leaves the assignee empty for an unassigned task or an unknown member', () => {
    const [unassigned] =
      groupBoard(STATUSES, [CONTACT_TASK], MEMBERS)[1]?.cards ?? []
    const [unknown] = groupBoard(STATUSES, [FOOTER_TASK], [])[1]?.cards ?? []

    expect(unassigned?.assignee).toBeUndefined()
    expect(unknown?.assignee).toBeUndefined()
  })
})
