import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import { isCommandAvailable } from './is-command-available'

function isAvailable(
  access: 'everyone' | 'editor' | 'manager',
  role: WorkspaceRole,
) {
  return isCommandAvailable({ access }, role)
}

describe('isCommandAvailable', () => {
  test.each(Object.values(WORKSPACE_ROLE))(
    'a command for everyone is open to %s',
    (role) => {
      expect(isAvailable('everyone', role)).toBe(true)
    },
  )

  test('a command for editors is closed to a guest only', () => {
    expect(isAvailable('editor', WORKSPACE_ROLE.OWNER)).toBe(true)
    expect(isAvailable('editor', WORKSPACE_ROLE.MEMBER)).toBe(true)
    expect(isAvailable('editor', WORKSPACE_ROLE.GUEST)).toBe(false)
  })

  test('a command for managers is open to an owner and an admin only', () => {
    expect(isAvailable('manager', WORKSPACE_ROLE.OWNER)).toBe(true)
    expect(isAvailable('manager', WORKSPACE_ROLE.ADMIN)).toBe(true)
    expect(isAvailable('manager', WORKSPACE_ROLE.MEMBER)).toBe(false)
    expect(isAvailable('manager', WORKSPACE_ROLE.GUEST)).toBe(false)
  })
})
