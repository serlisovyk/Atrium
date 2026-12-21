import { WORKSPACE_ROLE } from '@atrium/shared'
import { db } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addLabel } from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

export function seedLabelledTask() {
  const taskProject = seedTaskProject()

  const task = addTask(
    taskProject.project,
    taskProject.statuses[0]?.id ?? '',
    taskProject.users[OWNER].id,
  )

  const bug = addLabel(taskProject.project.id, 'bug')
  const design = addLabel(taskProject.project.id, 'design')
  const docs = addLabel(taskProject.project.id, 'docs')

  return { ...taskProject, task, bug, design, docs }
}

export function updateTask(
  api: ApiClient,
  userId: string,
  body: object,
  number = 1,
) {
  return api.as(userId).patch(API_ROUTES.workspace().project().tasks(number), body)
}

export function createTask(api: ApiClient, userId: string, body: object) {
  return api.as(userId).post(API_ROUTES.workspace().project().tasks(), body)
}

export function storedLabelIds(taskId: string) {
  return db.taskLabels
    .filter((row) => row.taskId === taskId)
    .map(({ labelId }) => labelId)
    .toSorted()
}
