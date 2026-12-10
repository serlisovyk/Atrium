import { NotFoundException } from '@nestjs/common'
import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { getCurrentWorkspace } from '@modules/workspaces/access/workspace-access.utils'

describe('getCurrentWorkspace', () => {
  test('answers the workspace the guard put on the request', () => {
    const context: WorkspaceContext = {
      workspace: { id: 'id', name: 'Team', slug: 'team', createdAt: new Date() },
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
