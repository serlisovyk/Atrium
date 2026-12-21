import { projectResponseSchema, taskResponseSchema } from '@atrium/shared'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { Session, Team } from './types'

export async function createProject(
  api: ApiClient,
  team: Team,
  key = PROJECT_KEY,
  body: object = {},
) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).projects, {
      name: `Project ${key}`,
      key,
      ...body,
    })

  return projectResponseSchema.parse(response.body).project
}

export async function createTask(
  api: ApiClient,
  team: Team,
  actor: Session,
  body: object = {},
  key = PROJECT_KEY,
) {
  const response = await api
    .as(actor)
    .post(API_ROUTES.workspace(team.slug).project(key).tasks(), {
      title: 'Fix the login',
      ...body,
    })

  return taskResponseSchema.parse(response.body).task
}

export async function addGuest(
  api: ApiClient,
  team: Team,
  guest: Session,
  key = PROJECT_KEY,
) {
  await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project(key).guests(), {
      userId: guest.id,
    })
}
