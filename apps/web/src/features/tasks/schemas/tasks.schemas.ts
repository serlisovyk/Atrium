import { z } from 'zod'
import {
  FIELD_ERROR_CODE,
  createTaskRequestSchema,
  createTimeEntryRequestSchema,
  ERROR_CODE,
  taskCommentRequestSchema,
  taskKeySchema,
  taskLinkGroupSchema,
  TASK_LABELS_MAX,
  taskWithWatchSchema,
} from '@atrium/shared'
import { NO_SPRINT_VALUE, TASK_POINTS_VALUES } from '../constants'
import { parseDuration, parseEstimate, toTaskKey } from '../utils'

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

export const taskLinkFormSchema = z.object({
  group: taskLinkGroupSchema,
  taskKey: z.string().superRefine((text, context) => {
    const key = toTaskKey(text)

    if (key === '') {
      context.addIssue({ code: 'custom', message: FIELD_ERROR_CODE.REQUIRED })

      return
    }

    if (taskKeySchema.safeParse(key).success) return

    context.addIssue({ code: 'custom', message: FIELD_ERROR_CODE.INVALID })
  }),
})

export const taskEditConflictSchema = z.object({
  error: z.object({
    code: z.literal(ERROR_CODE.TASK_EDIT_CONFLICT),
    details: z.object({ task: taskWithWatchSchema }),
  }),
})
