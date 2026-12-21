import { projectsResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { Session, Team } from '@tests/support/integration/types'

export async function postGuest(
  api: ApiClient,
  team: Team,
  key: string,
  guest: Session,
) {
  return api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project(key).guests(), {
      userId: guest.id,
    })
}

export async function keysSeenBy(api: ApiClient, team: Team, session: Session) {
  const response = await api
    .as(session)
    .get(API_ROUTES.workspace(team.slug).projects)

  return projectsResponseSchema.parse(response.body).projects.map(({ key }) => key)
}

export function countGuestRows(prisma: PrismaService, userId: string) {
  return prisma.db.projectGuest.count({ where: { membership: { userId } } })
}
