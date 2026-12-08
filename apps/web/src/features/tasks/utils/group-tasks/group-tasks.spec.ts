import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import {
  BACKLOG_STATUS,
  CONTACT_TASK,
  FOOTER_TASK,
  IDEA_TASK,
  MENU_TASK,
  STATUSES,
  TODO_STATUS,
} from '../../testing'
import { groupTasks } from './group-tasks'

const MEMBERS = [OWNER_MEMBER, REGULAR_MEMBER]

describe('groupTasks', () => {
  test('lists the groups in the order of the statuses and the tasks in the order given', () => {
    const groups = groupTasks(
      [MENU_TASK, FOOTER_TASK, IDEA_TASK, CONTACT_TASK],
      STATUSES,
      MEMBERS,
    )

    expect(groups.map(({ status }) => status.name)).toEqual([
      'Backlog',
      'To do',
      'In progress',
    ])
    expect(
      groups
        .find(({ status }) => status.id === TODO_STATUS.id)
        ?.items.map(({ task }) => task.key),
    ).toEqual(['WEB-1', 'WEB-2'])
  })

  test('leaves out a status without tasks', () => {
    const groups = groupTasks([IDEA_TASK], STATUSES, MEMBERS)

    expect(groups.map(({ status }) => status)).toEqual([BACKLOG_STATUS])
  })

  test('leaves out a task of an unknown status', () => {
    expect(groupTasks([FOOTER_TASK], [BACKLOG_STATUS], MEMBERS)).toEqual([])
  })

  test('pairs a task with its assignee and leaves it empty when the member is unknown', () => {
    const [group] = groupTasks([FOOTER_TASK, CONTACT_TASK], STATUSES, MEMBERS)

    expect(group?.items.map(({ assignee }) => assignee?.name)).toEqual([
      'Linus',
      undefined,
    ])
    expect(
      groupTasks([FOOTER_TASK], STATUSES, [])[0]?.items[0]?.assignee,
    ).toBeUndefined()
  })
})
