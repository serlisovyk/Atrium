import { NotFoundException } from '@nestjs/common'
import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/access'
import {
  getCurrentWorkspace,
  isWorkspaceEditor,
} from '@modules/workspaces/access/workspace-access.utils'
import { TEAM_SLUG } from '@tests/support/constants'

describe('getCurrentWorkspace', () => {
  test('answers the workspace the guard put on the request', () => {
    const context: WorkspaceContext = {
      workspace: { id: 'id', name: 'Team', slug: TEAM_SLUG, createdAt: new Date() },
      role: WORKSPACE_ROLE.OWNER,
    }

    expect(
      getCurrentWorkspace({ headers: {}, params: {}, workspace: context }),
    ).toBe(context)
  })

  test('answers 404 when the request has no workspace', () => {
    expect(() => getCurrentWorkspace({ headers: {}, params: {} })).toThrow(
      NotFoundException,
    )
  })
})

describe('isWorkspaceEditor', () => {
  test.each([
    [WORKSPACE_ROLE.OWNER, true],
    [WORKSPACE_ROLE.ADMIN, true],
    [WORKSPACE_ROLE.MEMBER, false],
    [WORKSPACE_ROLE.GUEST, false],
  ])('answers for the role %s: %s', (role, expected) => {
    expect(isWorkspaceEditor(role)).toBe(expected)
  })
})
