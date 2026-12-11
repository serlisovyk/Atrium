import { describe, expect, test } from 'vitest'
import type { MyTask } from '@atrium/shared'
import {
  BACKLOG_MY_TASK,
  DONE_MY_TASK,
  OVERDUE_MY_TASK,
  STARTED_MY_TASK,
  UNSTARTED_MY_TASK,
} from '../../testing'
import { toMyTaskGroups } from './to-my-task-groups'

const NOW = new Date(2026, 11, 11, 10)

const CANCELED_MY_TASK: MyTask = {
  ...DONE_MY_TASK,
  task: { ...DONE_MY_TASK.task, id: 'b0000000-0000-4000-8000-000000000013' },
  status: { ...DONE_MY_TASK.status, category: 'canceled' },
}

function idsOf(myTasks: readonly MyTask[]) {
  return toMyTaskGroups(myTasks, NOW).map(({ id }) => id)
}

describe('toMyTaskGroups', () => {
  test('gives no groups for no tasks', () => {
    expect(toMyTaskGroups([], NOW)).toEqual([])
  })

  test('puts the groups in the fixed order whatever the order of the answer', () => {
    const ids = idsOf([
      DONE_MY_TASK,
      BACKLOG_MY_TASK,
      UNSTARTED_MY_TASK,
      STARTED_MY_TASK,
    ])

    expect(ids).toEqual(['started', 'unstarted', 'backlog', 'closed'])
  })

  test('drops a group that has no tasks', () => {
    expect(idsOf([UNSTARTED_MY_TASK, DONE_MY_TASK])).toEqual(['unstarted', 'closed'])
  })

  test('puts done and canceled tasks in one group, in the order of the answer', () => {
    const [group] = toMyTaskGroups([DONE_MY_TASK, CANCELED_MY_TASK], NOW)

    expect(group?.id).toBe('closed')
    expect(group?.items.map(({ myTask }) => myTask)).toEqual([
      DONE_MY_TASK,
      CANCELED_MY_TASK,
    ])
  })

  test('keeps the order of the answer inside a group', () => {
    const [group] = toMyTaskGroups([OVERDUE_MY_TASK, UNSTARTED_MY_TASK], NOW)

    expect(group?.items.map(({ myTask }) => myTask.task.key)).toEqual([
      'MOB-11',
      'WEB-1',
    ])
  })

  test('marks an open task past its deadline and nothing else', () => {
    const [group] = toMyTaskGroups([OVERDUE_MY_TASK, UNSTARTED_MY_TASK], NOW)

    expect(group?.items.map(({ isOverdue }) => isOverdue)).toEqual([true, false])
  })

  test('does not mark a closed task', () => {
    const closedLate: MyTask = {
      ...DONE_MY_TASK,
      task: { ...DONE_MY_TASK.task, dueDate: '2020-01-15' },
    }

    const [group] = toMyTaskGroups([closedLate], NOW)

    expect(group?.items[0]?.isOverdue).toBe(false)
  })
})
