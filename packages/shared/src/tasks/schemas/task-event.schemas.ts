import { z } from 'zod'
import { statusCategorySchema } from '@/statuses/schemas'
import { TASK_EVENT_TYPE } from '../constants'
import { taskPrioritySchema } from './task.schemas'

export const taskEventTypeSchema = z.enum(TASK_EVENT_TYPE)

export function changeOf<Type extends string, Value extends z.ZodType>(
  type: Type,
  value: Value,
) {
  return z.object({ type: z.literal(type), before: value, after: value })
}

export const createdChangeSchema = changeOf(TASK_EVENT_TYPE.CREATED, z.null())

export const plainChangeSchemas = [
  changeOf(
    TASK_EVENT_TYPE.PRIORITY_CHANGED,
    z.object({ priority: taskPrioritySchema }),
  ),
  changeOf(
    TASK_EVENT_TYPE.POINTS_CHANGED,
    z.object({ points: z.number().int().nullable() }),
  ),
  changeOf(
    TASK_EVENT_TYPE.DUE_DATE_CHANGED,
    z.object({ dueDate: z.iso.date().nullable() }),
  ),
  changeOf(
    TASK_EVENT_TYPE.ESTIMATE_CHANGED,
    z.object({ estimateMinutes: z.number().int().nullable() }),
  ),
  changeOf(
    TASK_EVENT_TYPE.PARENT_CHANGED,
    z.object({ parentId: z.uuid().nullable() }),
  ),
  changeOf(TASK_EVENT_TYPE.TITLE_CHANGED, z.object({ title: z.string() })),
  changeOf(TASK_EVENT_TYPE.DESCRIPTION_CHANGED, z.null()),
] as const

export const taskEventChangeSchema = z.discriminatedUnion('type', [
  createdChangeSchema,
  changeOf(
    TASK_EVENT_TYPE.STATUS_CHANGED,
    z.object({ statusId: z.uuid(), category: statusCategorySchema }),
  ),
  changeOf(
    TASK_EVENT_TYPE.ASSIGNEE_CHANGED,
    z.object({ assigneeId: z.uuid().nullable() }),
  ),
  changeOf(
    TASK_EVENT_TYPE.LABELS_CHANGED,
    z.object({ labelIds: z.array(z.uuid()) }),
  ),
  changeOf(
    TASK_EVENT_TYPE.SPRINT_CHANGED,
    z.object({ sprintId: z.uuid().nullable() }),
  ),
  ...plainChangeSchemas,
])

export const taskEventSchema = z
  .object({
    id: z.uuid(),
    taskId: z.uuid(),
    actorId: z.uuid(),
    createdAt: z.iso.datetime(),
  })
  .and(taskEventChangeSchema)
