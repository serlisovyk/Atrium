import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import { FOOTER_TASK } from '../../testing'
import { getTimeAccess } from './get-time-access'

const USER_ID = OWNER_MEMBER.userId

const OWN_TASK = { ...FOOTER_TASK, assigneeId: USER_ID }

const OTHER_TASK = { ...FOOTER_TASK, assigneeId: REGULAR_MEMBER.userId }

describe('getTimeAccess', () => {
  test.each(['owner', 'admin', 'member'] as const)(
    'lets an %s log time on any task',
    (role) => {
      expect(getTimeAccess(role, USER_ID, OTHER_TASK, false)).toBe(true)
      expect(getTimeAccess(role, USER_ID, OWN_TASK, false)).toBe(true)
    },
  )

  test('lets a guest log time only on a task assigned to them', () => {
    expect(getTimeAccess('guest', USER_ID, OWN_TASK, false)).toBe(true)
    expect(getTimeAccess('guest', USER_ID, OTHER_TASK, false)).toBe(false)
    expect(
      getTimeAccess('guest', USER_ID, { ...FOOTER_TASK, assigneeId: null }, false),
    ).toBe(false)
  })

  test('does not know a guest without a user', () => {
    expect(getTimeAccess('guest', undefined, OWN_TASK, false)).toBe(false)
  })

  test.each(['owner', 'admin', 'member', 'guest'] as const)(
    'gives an %s nothing in an archived project',
    (role) => {
      expect(getTimeAccess(role, USER_ID, OWN_TASK, true)).toBe(false)
    },
  )
})
