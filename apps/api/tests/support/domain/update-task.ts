import { WORKSPACE_ROLE } from '@atrium/shared'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

export function updateTask(
  api: ApiClient,
  userId: string,
  body: object,
  path = API_ROUTES.workspace().project().tasks(1),
) {
  return api.as(userId).patch(path, body)
}

export function seedTask(changes = {}) {
  const seeded = seedTaskProject()

  const task = addTask(
    seeded.project,
    seeded.statuses[0]?.id ?? '',
    seeded.users[OWNER].id,
    changes,
  )

  return { ...seeded, task }
}
