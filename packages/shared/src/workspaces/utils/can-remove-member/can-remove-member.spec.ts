import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@/workspaces/constants'
import type { WorkspaceRole } from '@/workspaces/types'
import { canRemoveMember } from './can-remove-member'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const ALL_ROLES: WorkspaceRole[] = [OWNER, ADMIN, MEMBER, GUEST]

const TOUCHABLE: Record<WorkspaceRole, WorkspaceRole[]> = {
  [OWNER]: [ADMIN, MEMBER, GUEST],
  [ADMIN]: [MEMBER, GUEST],
  [MEMBER]: [],
  [GUEST]: [],
}

const REMOVALS = ALL_ROLES.flatMap((actor) =>
  ALL_ROLES.map((target) => ({
    actor,
    target,
    allowed: TOUCHABLE[actor].includes(target),
  })),
)

describe('canRemoveMember', () => {
  test.each(REMOVALS)(
    'a $actor removing a $target: $allowed',
    ({ actor, target, allowed }) => {
      expect(canRemoveMember(actor, target)).toBe(allowed)
    },
  )

  test.each(ALL_ROLES)('nobody may remove the owner (%s tries)', (actor) => {
    expect(canRemoveMember(actor, OWNER)).toBe(false)
  })
})
