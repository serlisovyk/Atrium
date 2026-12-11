import {
  TASK_POINTS,
  TASK_TITLE_MAX_LENGTH,
  type CreateTaskFromTemplateRequest,
  type CreateTaskRequest,
  type TaskTemplate,
} from '@atrium/shared'
import type { TaskTemplateRow } from './task-templates.types'

export function toNameKey(name: string): string {
  return name.toLowerCase()
}

function pick<Value>(sent: Value | undefined, fallback: Value): Value {
  if (sent === undefined) return fallback

  return sent
}

function toPoints(points: number | null): CreateTaskRequest['points'] {
  const known = TASK_POINTS.find((value) => value === points)

  return known ?? null
}

export function toTaskTemplate(row: TaskTemplateRow): TaskTemplate {
  const { labels, ...fields } = row

  const labelIds = labels.map(({ labelId }) => labelId).toSorted()

  return { ...fields, labelIds }
}

export function toTemplateTitle(titlePrefix: string, title: string): string {
  if (titlePrefix === '') return title

  const prefixed = `${titlePrefix} ${title}`

  return prefixed
}

export function isTitleTooLong(title: string): boolean {
  return title.length > TASK_TITLE_MAX_LENGTH
}

export function toTaskLabelIds(
  template: TaskTemplateRow,
  request: CreateTaskFromTemplateRequest,
): string[] {
  const templateLabelIds = template.labels.map(({ labelId }) => labelId)

  const labelIds = new Set(pick(request.labelIds, templateLabelIds))

  const uniqueIds = [...labelIds]

  return uniqueIds
}

export function toTaskRequest(
  template: TaskTemplateRow,
  request: CreateTaskFromTemplateRequest,
): CreateTaskRequest {
  const { title, statusId } = request

  const assigneeId = request.assigneeId ?? null
  const dueDate = request.dueDate ?? null
  const sprintId = request.sprintId ?? null
  const parentId = request.parentId ?? null

  return {
    title: toTemplateTitle(template.titlePrefix, title),
    description: pick(request.description, template.description),
    priority: pick(request.priority, template.priority),
    estimateMinutes: pick(request.estimateMinutes, template.estimateMinutes),
    points: pick(request.points, toPoints(template.points)),
    assigneeId,
    dueDate,
    sprintId,
    parentId,
    statusId,
  }
}
