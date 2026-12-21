import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addLabel } from '@tests/support/seed/projects'
import {
  addTaskTemplate,
  addTaskTemplateLabel,
} from '@tests/support/seed/task-templates'
import { seedTaskProject } from '@tests/support/seed/tasks'

export const TITLE = { title: 'Login fails' }

export function seedBugTemplate() {
  const taskProject = seedTaskProject()

  const label = addLabel(taskProject.project.id, 'bug')

  const template = addTaskTemplate(taskProject.project.id, 'Bug', {
    titlePrefix: 'Bug:',
    description: 'Steps to reproduce',
    priority: 'high',
    estimateMinutes: 60,
    points: 3,
  })

  addTaskTemplateLabel(template.id, label.id)

  return { ...taskProject, label, template }
}

export function createFromTemplate(
  api: ApiClient,
  userId: string,
  templateId: string,
  body: object = TITLE,
  key = PROJECT_KEY,
) {
  const path = API_ROUTES.workspace().project(key).taskFromTemplate(templateId)

  return api.as(userId).post(path, body)
}
