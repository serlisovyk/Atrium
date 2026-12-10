import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import { canInvite, toExpiresAt } from '@modules/workspaces/invites/invites.utils'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

describe('canInvite', () => {
  test.each<[WorkspaceRole, WorkspaceRole, boolean]>([
    [OWNER, ADMIN, true],
    [OWNER, MEMBER, true],
    [OWNER, GUEST, true],
    [OWNER, OWNER, false],
    [ADMIN, ADMIN, false],
    [ADMIN, MEMBER, true],
    [ADMIN, GUEST, true],
    [ADMIN, OWNER, false],
    [MEMBER, GUEST, false],
    [MEMBER, MEMBER, false],
    [GUEST, GUEST, false],
  ])('a %s inviting as %s: %s', (actor, role, isAllowed) => {
    expect(canInvite(actor, role)).toBe(isAllowed)
  })
})

describe('toExpiresAt', () => {
  const now = new Date('2026-12-05T12:00:00.000Z')

  test.each([
    [1, '2026-12-06T12:00:00.000Z'],
    [7, '2026-12-12T12:00:00.000Z'],
    [30, '2027-01-04T12:00:00.000Z'],
  ])('%i days from now is %s', (days, expected) => {
    expect(toExpiresAt(days, now).toISOString()).toBe(expected)
  })

  test('does not change the date it is given', () => {
    toExpiresAt(7, now)

    expect(now.toISOString()).toBe('2026-12-05T12:00:00.000Z')
  })
})
