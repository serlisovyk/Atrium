import {
  TASK_POINTS,
  TASK_TITLE_MAX_LENGTH,
  type CreateTaskFromTemplateRequest,
  type CreateTaskRequest,
  type TaskTemplate,
} from '@atrium/shared'
import { pickSent, toLabelIds } from '@shared/utils'
import type { TaskTemplateRow } from './task-templates.types'

function toPoints(points: number | null): CreateTaskRequest['points'] {
  const known = TASK_POINTS.find((value) => value === points)

  return known ?? null
}

export function toTaskTemplate(row: TaskTemplateRow): TaskTemplate {
  const { labels, ...fields } = row

  return { ...fields, labelIds: toLabelIds(labels) }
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
  const labelIds = new Set(pickSent(request.labelIds, toLabelIds(template.labels)))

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
    description: pickSent(request.description, template.description),
    priority: pickSent(request.priority, template.priority),
    estimateMinutes: pickSent(request.estimateMinutes, template.estimateMinutes),
    points: pickSent(request.points, toPoints(template.points)),
    assigneeId,
    dueDate,
    sprintId,
    parentId,
    statusId,
  }
}
