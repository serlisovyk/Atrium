import { savedResponseSchema, type SavedKind } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session } from '@tests/support/integration/types'

export async function listSavedAs(
  api: ApiClient,
  session: Session,
  kind?: SavedKind,
) {
  const query = kind ? `?kind=${kind}` : ''

  const response = await api.as(session).get(API_ROUTES.saved.root + query)

  return savedResponseSchema.parse(response.body).items
}

export function createSavedHarness(
  getApi: () => ApiClient,
  getPrisma: () => PrismaService,
  emailDomain: string,
) {
  const helpers = createIntegrationHelpers(getApi, getPrisma, emailDomain)

  async function seedWorkspace(key = PROJECT_KEY) {
    const team = await helpers.createTeam('Team')

    const project = await createProject(getApi(), team, key)

    const task = await createTask(getApi(), team, team.owner, {}, key)

    return { team, project, task }
  }

  return { ...helpers, seedWorkspace }
}
