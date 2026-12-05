import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import { canChangeRole, canRemove } from '@modules/members/members.utils'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const ALL_ROLES: WorkspaceRole[] = [OWNER, ADMIN, MEMBER, GUEST]

const GIVEN_ROLES: WorkspaceRole[] = [ADMIN, MEMBER, GUEST]

// Who may touch whom, written out by hand from the matrix of the spec.
const TOUCHABLE: Record<WorkspaceRole, WorkspaceRole[]> = {
  [OWNER]: [ADMIN, MEMBER, GUEST],
  [ADMIN]: [MEMBER, GUEST],
  [MEMBER]: [],
  [GUEST]: [],
}

// Which roles each actor may give.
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

const REMOVALS = ALL_ROLES.flatMap((actor) =>
  ALL_ROLES.map((target) => ({
    actor,
    target,
    allowed: TOUCHABLE[actor].includes(target),
  })),
)

describe('canChangeRole', () => {
  test.each(ROLE_CHANGES)(
    'a $actor changing a $target to $role: $allowed',
    ({ actor, target, role, allowed }) => {
      expect(canChangeRole(actor, target, role)).toBe(allowed)
    },
  )

  test.each(ALL_ROLES)(
    'nobody may turn a member into an owner (%s tries)',
    (actor) => {
      for (const target of ALL_ROLES) {
        expect(canChangeRole(actor, target, OWNER)).toBe(false)
      }
    },
  )

  test('an admin may not make anybody an admin', () => {
    expect(canChangeRole(ADMIN, MEMBER, ADMIN)).toBe(false)
    expect(canChangeRole(ADMIN, GUEST, ADMIN)).toBe(false)
  })

  test('the owner may not change the owner, themselves included', () => {
    for (const role of GIVEN_ROLES) {
      expect(canChangeRole(OWNER, OWNER, role)).toBe(false)
    }
  })
})

describe('canRemove', () => {
  test.each(REMOVALS)(
    'a $actor removing a $target: $allowed',
    ({ actor, target, allowed }) => {
      expect(canRemove(actor, target)).toBe(allowed)
    },
  )

  test.each(ALL_ROLES)('nobody may remove the owner (%s tries)', (actor) => {
    expect(canRemove(actor, OWNER)).toBe(false)
  })
})
