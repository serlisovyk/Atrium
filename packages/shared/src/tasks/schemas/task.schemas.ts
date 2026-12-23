import { z } from 'zod'
import { projectParamsSchema } from '@/projects/schemas'
import {
  DEFAULT_TASK_PRIORITY,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_ESTIMATE_MAX_MINUTES,
  TASK_ESTIMATE_STEP_MINUTES,
  TASK_LABELS_MAX,
  TASK_NUMBER_MAX,
  TASK_POINTS,
  TASK_PRIORITY,
  TASK_TITLE_MAX_LENGTH,
  TASK_TITLE_MIN_LENGTH,
} from '../constants'

export const taskPrioritySchema = z.enum(TASK_PRIORITY)

export const taskPointsSchema = z.literal(TASK_POINTS)

export const taskTitleSchema = z
  .string()
  .trim()
  .min(TASK_TITLE_MIN_LENGTH)
  .max(TASK_TITLE_MAX_LENGTH)

export const taskDescriptionSchema = z
  .string()
  .trim()
  .max(TASK_DESCRIPTION_MAX_LENGTH)

export const taskEstimateSchema = z
  .number()
  .int()
  .min(TASK_ESTIMATE_STEP_MINUTES)
  .max(TASK_ESTIMATE_MAX_MINUTES)
  .multipleOf(TASK_ESTIMATE_STEP_MINUTES)

export const subtaskProgressSchema = z.object({
  done: z.number().int().min(0),
  total: z.number().int().min(0),
})

export const taskSchema = z.object({
  id: z.uuid(),
  number: z.number().int().min(1),
  key: z.string(),
  title: z.string(),
  description: z.string(),
  statusId: z.uuid(),
  assigneeId: z.uuid().nullable(),
  creatorId: z.uuid().nullable(),
  dueDate: z.iso.date().nullable(),
  estimateMinutes: z.number().int().nullable(),
  spentMinutes: z.number().int().min(0),
  spentWithSubtasksMinutes: z.number().int().min(0),
  priority: taskPrioritySchema,
  points: z.number().int().nullable(),
  sprintId: z.uuid().nullable(),
  parentId: z.uuid().nullable(),
  parentKey: z.string().nullable(),
  subtaskProgress: subtaskProgressSchema,
  isBlocked: z.boolean(),
  attachmentCount: z.number().int().min(0),
  labelIds: z.array(z.uuid()),
  closedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export const taskWithSavedSchema = taskSchema.extend({ isSaved: z.boolean() })

export const taskWithWatchSchema = taskWithSavedSchema.extend({
  isWatching: z.boolean(),
  watcherCount: z.number().int().min(0),
})

export const taskParamsSchema = projectParamsSchema.extend({
  number: z.coerce.number().int().min(1).max(TASK_NUMBER_MAX),
})

export const createTaskRequestSchema = z.object({
  title: taskTitleSchema,
  description: taskDescriptionSchema.default(''),
  assigneeId: z.uuid().nullable().default(null),
  dueDate: z.iso.date().nullable().default(null),
  estimateMinutes: taskEstimateSchema.nullable().default(null),
  priority: taskPrioritySchema.default(DEFAULT_TASK_PRIORITY),
  points: taskPointsSchema.nullable().default(null),
  sprintId: z.uuid().nullable().default(null),
  parentId: z.uuid().nullable().default(null),
  statusId: z.uuid().optional(),
  labelIds: z.array(z.uuid()).max(TASK_LABELS_MAX).optional(),
})

export const updateTaskRequestSchema = z
  .object({
    title: taskTitleSchema.optional(),
    description: taskDescriptionSchema.optional(),
    statusId: z.uuid().optional(),
    assigneeId: z.uuid().nullable().optional(),
    dueDate: z.iso.date().nullable().optional(),
    estimateMinutes: taskEstimateSchema.nullable().optional(),
    priority: taskPrioritySchema.optional(),
    points: taskPointsSchema.nullable().optional(),
    sprintId: z.uuid().nullable().optional(),
    parentId: z.uuid().nullable().optional(),
    labelIds: z.array(z.uuid()).max(TASK_LABELS_MAX).optional(),
    expectedUpdatedAt: z.iso.datetime().optional(),
  })
  .refine((body) => Object.keys(body).some((field) => field !== 'expectedUpdatedAt'))

export const moveTaskRequestSchema = z.object({
  statusId: z.uuid(),
  beforeId: z.uuid().nullable().default(null),
  afterId: z.uuid().nullable().default(null),
})

export const taskResponseSchema = z.object({ task: taskWithWatchSchema })

export const tasksResponseSchema = z.object({
  tasks: z.array(taskWithWatchSchema),
  total: z.number().int().min(0),
})
