import { labelResponseSchema, labelsResponseSchema } from '@atrium/shared'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { Team } from '@tests/support/integration/types'

export async function addLabel(api: ApiClient, team: Team, name: string) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().labels(), { name })

  return labelResponseSchema.parse(response.body).label
}

export async function labelNamesOf(api: ApiClient, team: Team, key = PROJECT_KEY) {
  const response = await api
    .as(team.owner)
    .get(API_ROUTES.workspace(team.slug).project(key).labels())

  return labelsResponseSchema.parse(response.body).labels.map(({ name }) => name)
}
