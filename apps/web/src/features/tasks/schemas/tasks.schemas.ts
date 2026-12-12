import { z } from 'zod'
import {
  createTaskRequestSchema,
  createTimeEntryRequestSchema,
  taskCommentRequestSchema,
  TASK_LABELS_MAX,
} from '@atrium/shared'
import { NO_SPRINT_VALUE, TASK_POINTS_VALUES } from '../constants'
import { parseDuration, parseEstimate } from '../utils'

const { title, priority, description } = createTaskRequestSchema.shape

export const estimateFormSchema = z.string().superRefine((value, context) => {
  const parsed = parseEstimate(value)

  if (parsed.isValid) return

  context.addIssue({ code: 'custom', message: parsed.code })
})

export const pointsFormSchema = z.literal(TASK_POINTS_VALUES)

export const labelIdsFormSchema = z.array(z.uuid()).max(TASK_LABELS_MAX)

export const createTaskFormSchema = z.object({
  title,
  statusId: z.uuid(),
  assigneeId: z.union([z.literal(''), z.uuid()]),
  priority: priority.unwrap(),
  dueDate: z.union([z.literal(''), z.iso.date()]),
  estimate: estimateFormSchema,
})

export const taskFormSchema = createTaskFormSchema.extend({
  description: description.unwrap(),
  points: pointsFormSchema,
  sprintId: z.union([z.literal(NO_SPRINT_VALUE), z.uuid()]),
})

export const templateTaskFormSchema = createTaskFormSchema.extend({
  description: description.unwrap(),
  points: pointsFormSchema,
  sprintId: z.union([z.literal(NO_SPRINT_VALUE), z.uuid()]),
  labelIds: labelIdsFormSchema,
})

export const subtaskFormSchema = z.object({ title })

export const commentFormSchema = z.object({
  body: taskCommentRequestSchema.shape.body,
})

export const timeEntryFormSchema = z.object({
  duration: z.string().superRefine((value, context) => {
    const parsed = parseDuration(value)

    if (parsed.isValid) return

    context.addIssue({ code: 'custom', message: parsed.code })
  }),
  date: createTimeEntryRequestSchema.shape.date,
  note: createTimeEntryRequestSchema.shape.note.unwrap(),
})
