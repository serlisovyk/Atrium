import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import {
  toProjectsOfUserWhere,
  toVisibleProjectsWhere,
} from '@modules/tracker/projects/access/project-access.utils'

describe('toVisibleProjectsWhere', () => {
  const workspace = { id: 'workspace-id' }

  test.each([WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN, WORKSPACE_ROLE.MEMBER])(
    'is the whole workspace for the role %s',
    (role) => {
      expect(toVisibleProjectsWhere({ workspace, role }, 'user-id')).toEqual({
        workspaceId: 'workspace-id',
      })
    },
  )

  test('is the projects a guest was added to', () => {
    const where = toVisibleProjectsWhere(
      { workspace, role: WORKSPACE_ROLE.GUEST },
      'user-id',
    )

    expect(where).toEqual({
      workspaceId: 'workspace-id',
      guests: { some: { membership: { userId: 'user-id' } } },
    })
  })
})

describe('toProjectsOfUserWhere', () => {
  test('is a project of a workspace the user is a full member of, or one they were added to', () => {
    expect(toProjectsOfUserWhere('user-id')).toEqual({
      OR: [
        {
          workspace: {
            memberships: {
              some: { userId: 'user-id', role: { not: WORKSPACE_ROLE.GUEST } },
            },
          },
        },
        { guests: { some: { membership: { userId: 'user-id' } } } },
      ],
    })
  })
})
