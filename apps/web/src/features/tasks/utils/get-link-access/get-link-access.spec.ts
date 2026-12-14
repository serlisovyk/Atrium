import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import { FOOTER_TASK } from '../../testing'
import { getLinkAccess } from './get-link-access'

const USER_ID = OWNER_MEMBER.userId

const OWN_TASK = { ...FOOTER_TASK, assigneeId: USER_ID }

const OTHER_TASK = { ...FOOTER_TASK, assigneeId: REGULAR_MEMBER.userId }

describe('getLinkAccess', () => {
  test.each(['owner', 'admin', 'member'] as const)(
    'lets an %s change the links of any task',
    (role) => {
      expect(getLinkAccess(role, USER_ID, OTHER_TASK, false)).toBe(true)
    },
  )

  test('lets a guest change the links only of a task assigned to them', () => {
    expect(getLinkAccess('guest', USER_ID, OWN_TASK, false)).toBe(true)
    expect(getLinkAccess('guest', USER_ID, OTHER_TASK, false)).toBe(false)
    expect(getLinkAccess('guest', undefined, OWN_TASK, false)).toBe(false)
  })

  test.each(['owner', 'admin', 'member', 'guest'] as const)(
    'gives a %s nothing in an archived project',
    (role) => {
      expect(getLinkAccess(role, USER_ID, OWN_TASK, true)).toBe(false)
    },
  )
})
