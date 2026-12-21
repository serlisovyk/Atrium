import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { NON_GUEST_ROLES, WORKSPACE_EDITOR_ROLES } from '@modules/workspaces/access'

describe('NON_GUEST_ROLES and WORKSPACE_EDITOR_ROLES', () => {
  test('an editor is an owner or an admin', () => {
    expect(WORKSPACE_EDITOR_ROLES).toEqual([
      WORKSPACE_ROLE.OWNER,
      WORKSPACE_ROLE.ADMIN,
    ])
  })

  test('everyone but a guest is not a guest', () => {
    expect(NON_GUEST_ROLES).toEqual([
      WORKSPACE_ROLE.OWNER,
      WORKSPACE_ROLE.ADMIN,
      WORKSPACE_ROLE.MEMBER,
    ])
  })
})
