import { randomUUID } from 'node:crypto'
import {
  db,
  type StoredTaskTemplate,
  type StoredTaskTemplateLabel,
} from '@tests/support/fake-prisma'

export function addTaskTemplate(
  projectId: string,
  name: string,
  changes: Partial<StoredTaskTemplate> = {},
) {
  const template: StoredTaskTemplate = {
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
  const templateLabel: StoredTaskTemplateLabel = { templateId, labelId }

  db.taskTemplateLabels.push(templateLabel)

  return templateLabel
}
