import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import { FOOTER_TASK } from '../../testing'
import { getTaskAccess } from './get-task-access'

const OWN_TASK = {
  ...FOOTER_TASK,
  creatorId: OWNER_MEMBER.userId,
  assigneeId: OWNER_MEMBER.userId,
}

const OTHER_TASK = {
  ...FOOTER_TASK,
  creatorId: REGULAR_MEMBER.userId,
  assigneeId: REGULAR_MEMBER.userId,
}

const USER_ID = OWNER_MEMBER.userId

describe('getTaskAccess', () => {
  test.each(['owner', 'admin'] as const)('lets an %s do everything', (role) => {
    expect(getTaskAccess(role, USER_ID, OTHER_TASK, false)).toEqual({
      canEdit: true,
      canChangeStatus: true,
      canDelete: true,
      canAddSubtask: true,
    })
  })

  test('lets a member edit every task but delete only their own', () => {
    expect(getTaskAccess('member', USER_ID, OTHER_TASK, false)).toEqual({
      canEdit: true,
      canChangeStatus: true,
      canDelete: false,
      canAddSubtask: true,
    })
    expect(getTaskAccess('member', USER_ID, OWN_TASK, false).canDelete).toBe(true)
  })

  test('lets a guest change only the status of their own task', () => {
    expect(getTaskAccess('guest', USER_ID, OWN_TASK, false)).toEqual({
      canEdit: false,
      canChangeStatus: true,
      canDelete: false,
      canAddSubtask: false,
    })
    expect(getTaskAccess('guest', USER_ID, OTHER_TASK, false)).toEqual({
      canEdit: false,
      canChangeStatus: false,
      canDelete: false,
      canAddSubtask: false,
    })
  })

  test.each(['owner', 'admin', 'member', 'guest'] as const)(
    'leaves a %s nothing in an archived project',
    (role) => {
      expect(getTaskAccess(role, USER_ID, OWN_TASK, true)).toEqual({
        canEdit: false,
        canChangeStatus: false,
        canDelete: false,
        canAddSubtask: false,
      })
    },
  )

  test('does not know a user without an id', () => {
    expect(getTaskAccess('guest', undefined, OWN_TASK, false).canChangeStatus).toBe(
      false,
    )
  })
})
