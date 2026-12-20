import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { canMoveTask } from '@modules/tracker/tasks/tasks-access.utils'

const USER_ID = '0195d6c0-0000-7000-8000-000000000003'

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
