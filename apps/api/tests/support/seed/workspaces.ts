import { randomUUID } from 'node:crypto'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import { ONE_SECOND_MS, ROLE_ORDER, TEAM_SLUG } from '@tests/support/constants'
import { db } from '@tests/support/fake-prisma'
import { addUser } from './users'

export function addWorkspace(slug: string, name = slug) {
  const workspace = {
    id: randomUUID(),
    name,
    slug,
    iconFileId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  db.workspaces.push(workspace)

  return workspace
}

export function join(userId: string, workspaceId: string, role: WorkspaceRole) {
  const latest = Math.max(0, ...db.memberships.map(({ createdAt }) => +createdAt))

  db.memberships.push({
    id: randomUUID(),
    userId,
    workspaceId,
    role,
    createdAt: new Date(latest + ONE_SECOND_MS),
  })
}

export function seedTeam(slug = TEAM_SLUG, name = slug) {
  const { id: teamId } = addWorkspace(slug, name)

  const users = {
    [WORKSPACE_ROLE.OWNER]: addUser('Owen'),
    [WORKSPACE_ROLE.ADMIN]: addUser('Alice'),
    [WORKSPACE_ROLE.MEMBER]: addUser('Mia'),
    [WORKSPACE_ROLE.GUEST]: addUser('Gus'),
  }

  for (const role of ROLE_ORDER) join(users[role].id, teamId, role)

  return { teamId, users }
}

export function roleOf(userId: string, workspaceId: string) {
  return db.memberships.find(
    (membership) =>
      membership.userId === userId && membership.workspaceId === workspaceId,
  )?.role
}
