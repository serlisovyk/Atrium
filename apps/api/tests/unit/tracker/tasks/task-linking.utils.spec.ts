import { describe, expect, test } from 'vitest'
import { TASK_EVENT_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import {
  canLinkTasks,
  toLinkEvents,
} from '@modules/tracker/tasks/linking/task-linking.utils'
import type { TaskLinkRow } from '@modules/tracker/tasks/links/task-links.types'
import { UNKNOWN_ID } from '@tests/support/constants'

const LOW_ID = UNKNOWN_ID

const HIGH_ID = '0195d6c0-0000-7000-8000-000000000002'

const USER_ID = '0195d6c0-0000-7000-8000-000000000009'

describe('toLinkEvents', () => {
  const link: TaskLinkRow = {
    id: HIGH_ID,
    type: 'blocks',
    fromTaskId: LOW_ID,
    toTaskId: HIGH_ID,
  }

  test('records an added link on both tasks, each with the other task', () => {
    expect(toLinkEvents(TASK_EVENT_TYPE.LINK_ADDED, link, USER_ID)).toEqual([
      {
        type: 'link_added',
        taskId: LOW_ID,
        actorId: USER_ID,
        before: null,
        after: { linkType: 'blocks', group: 'blocks', taskId: HIGH_ID },
      },
      {
        type: 'link_added',
        taskId: HIGH_ID,
        actorId: USER_ID,
        before: null,
        after: { linkType: 'blocks', group: 'blockedBy', taskId: LOW_ID },
      },
    ])
  })

  test('records a removed link with the link in its before', () => {
    const [first] = toLinkEvents(TASK_EVENT_TYPE.LINK_REMOVED, link, USER_ID)

    expect(first).toEqual({
      type: 'link_removed',
      taskId: LOW_ID,
      actorId: USER_ID,
      before: { linkType: 'blocks', group: 'blocks', taskId: HIGH_ID },
      after: null,
    })
  })
})

describe('canLinkTasks', () => {
  const task = {
    id: LOW_ID,
    creatorId: HIGH_ID,
    assigneeId: USER_ID,
    parentId: null,
  }

  test.each([WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN, WORKSPACE_ROLE.MEMBER])(
    'lets %s link any task, of any project',
    (role) => {
      expect(canLinkTasks(role, HIGH_ID, task, false)).toBe(true)
    },
  )

  test('lets a guest link the task assigned to them inside their project', () => {
    expect(canLinkTasks(WORKSPACE_ROLE.GUEST, USER_ID, task, true)).toBe(true)
  })

  test('keeps a guest out of a task that is not assigned to them', () => {
    expect(canLinkTasks(WORKSPACE_ROLE.GUEST, HIGH_ID, task, true)).toBe(false)
  })

  test('keeps a guest inside one project', () => {
    expect(canLinkTasks(WORKSPACE_ROLE.GUEST, USER_ID, task, false)).toBe(false)
  })
})
