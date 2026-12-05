import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@/workspaces/constants'
import type { WorkspaceRole } from '@/workspaces/types'
import { canChangeMemberRole } from './can-change-member-role'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const ALL_ROLES: WorkspaceRole[] = [OWNER, ADMIN, MEMBER, GUEST]

const GIVEN_ROLES: WorkspaceRole[] = [ADMIN, MEMBER, GUEST]

const TOUCHABLE: Record<WorkspaceRole, WorkspaceRole[]> = {
  [OWNER]: [ADMIN, MEMBER, GUEST],
  [ADMIN]: [MEMBER, GUEST],
  [MEMBER]: [],
  [GUEST]: [],
}

const GIVABLE: Record<WorkspaceRole, WorkspaceRole[]> = {
  [OWNER]: [ADMIN, MEMBER, GUEST],
  [ADMIN]: [MEMBER, GUEST],
  [MEMBER]: [],
  [GUEST]: [],
}

const ROLE_CHANGES = ALL_ROLES.flatMap((actor) =>
  ALL_ROLES.flatMap((target) =>
    GIVEN_ROLES.map((role) => ({
      actor,
      target,
      role,
      allowed: TOUCHABLE[actor].includes(target) && GIVABLE[actor].includes(role),
    })),
  ),
)

describe('canChangeMemberRole', () => {
  test.each(ROLE_CHANGES)(
    'a $actor changing a $target to $role: $allowed',
    ({ actor, target, role, allowed }) => {
      expect(canChangeMemberRole(actor, target, role)).toBe(allowed)
    },
  )

  test.each(ALL_ROLES)(
    'nobody may turn a member into an owner (%s tries)',
    (actor) => {
      for (const target of ALL_ROLES) {
        expect(canChangeMemberRole(actor, target, OWNER)).toBe(false)
      }
    },
  )

  test('an admin may not make anybody an admin', () => {
    expect(canChangeMemberRole(ADMIN, MEMBER, ADMIN)).toBe(false)
    expect(canChangeMemberRole(ADMIN, GUEST, ADMIN)).toBe(false)
  })

  test('the owner may not change the owner, themselves included', () => {
    for (const role of GIVEN_ROLES) {
      expect(canChangeMemberRole(OWNER, OWNER, role)).toBe(false)
    }
  })
})
