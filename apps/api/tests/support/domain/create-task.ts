import { type StatusCategory } from '@atrium/shared'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addProject, addStatuses } from '@tests/support/seed/projects'
import { seedTeam } from '@tests/support/seed/workspaces'

export const TITLE = { title: 'Plan the launch' }

export function createTask(
  api: ApiClient,
  userId: string,
  body: object = TITLE,
  path = API_ROUTES.workspace().project().tasks(),
) {
  return api.as(userId).post(path, body)
}

export function seedWithStatuses(categories: StatusCategory[]) {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY)

  return { teamId, users, project, statuses: addStatuses(project.id, categories) }
}
