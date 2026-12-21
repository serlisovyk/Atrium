import { WORKSPACE_ROLE } from '@atrium/shared'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { seedLinkedTasks } from '@tests/support/seed/tasks'
import { addTask, addTaskLink } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

export function fillLinks(
  seeded: ReturnType<typeof seedLinkedTasks>,
  taskId: string,
  count: number,
) {
  const { users, project, backlog } = seeded

  for (let index = 0; index < count; index += 1) {
    const other = addTask(project, backlog, users[OWNER].id)

    addTaskLink(taskId, other.id, 'relates', users[OWNER].id)
  }
}

export function linkTasks(
  api: ApiClient,
  userId: string,
  body: object,
  path = API_ROUTES.workspace().project().task().links(),
) {
  return api.as(userId).post(path, body)
}
