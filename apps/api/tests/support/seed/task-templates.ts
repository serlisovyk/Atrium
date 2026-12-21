import { randomUUID } from 'node:crypto'
import type {
  TaskTemplate,
  TaskTemplateLabel,
} from '@common/prisma/generated/client'
import { db } from '@tests/support/fake-prisma'

export function addTaskTemplate(
  projectId: string,
  name: string,
  changes: Partial<TaskTemplate> = {},
) {
  const template: TaskTemplate = {
    id: randomUUID(),
    projectId,
    name,
    nameKey: name.toLowerCase(),
    titlePrefix: '',
    description: '',
    priority: 'none',
    estimateMinutes: null,
    points: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...changes,
  }

  db.taskTemplates.push(template)

  return template
}

export function addTaskTemplateLabel(templateId: string, labelId: string) {
  const templateLabel: TaskTemplateLabel = { templateId, labelId }

  db.taskTemplateLabels.push(templateLabel)

  return templateLabel
}
