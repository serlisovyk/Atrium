import { WORKSPACE_ROLE } from '@atrium/shared'
import { Prisma } from '@common/prisma'
import type { ProjectVisibility } from './project-access.types'

export function toVisibleProjectsCondition(
  visibility: ProjectVisibility,
  userId: string,
): Prisma.Sql {
  const { workspace, role } = visibility

  const ofWorkspace = Prisma.sql`projects.workspace_id = ${workspace.id}::uuid`

  if (role !== WORKSPACE_ROLE.GUEST) return ofWorkspace

  return Prisma.sql`${ofWorkspace} AND EXISTS (
    SELECT 1
    FROM project_guests
    JOIN memberships ON memberships.id = project_guests.membership_id
    WHERE project_guests.project_id = projects.id
      AND memberships.user_id = ${userId}::uuid
  )`
}
