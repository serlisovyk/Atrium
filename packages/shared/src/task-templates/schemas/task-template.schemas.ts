import { z } from 'zod'
import { projectParamsSchema } from '@/projects/schemas'
import { DEFAULT_TASK_PRIORITY, TASK_LABELS_MAX } from '@/tasks/constants'
import {
  taskDescriptionSchema,
  taskEstimateSchema,
  taskPointsSchema,
  taskPrioritySchema,
  taskTitleSchema,
} from '@/tasks/schemas'
import {
  TASK_TEMPLATE_NAME_MAX_LENGTH,
  TASK_TEMPLATE_NAME_MIN_LENGTH,
  TASK_TEMPLATE_TITLE_PREFIX_MAX_LENGTH,
} from '../constants'

const templateNameSchema = z
  .string()
  .trim()
  .min(TASK_TEMPLATE_NAME_MIN_LENGTH)
  .max(TASK_TEMPLATE_NAME_MAX_LENGTH)

const titlePrefixSchema = z
  .string()
  .trim()
  .max(TASK_TEMPLATE_TITLE_PREFIX_MAX_LENGTH)

const labelIdsSchema = z.array(z.uuid()).max(TASK_LABELS_MAX)

export const taskTemplateSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  titlePrefix: z.string(),
  description: z.string(),
  labelIds: z.array(z.uuid()),
  priority: taskPrioritySchema,
  estimateMinutes: z.number().int().nullable(),
  points: z.number().int().nullable(),
})

export const taskTemplateParamsSchema = projectParamsSchema.extend({
  id: z.uuid(),
})

export const createTaskTemplateRequestSchema = z.object({
  name: templateNameSchema,
  titlePrefix: titlePrefixSchema.default(''),
  description: taskDescriptionSchema.default(''),
  labelIds: labelIdsSchema.default([]),
  priority: taskPrioritySchema.default(DEFAULT_TASK_PRIORITY),
  estimateMinutes: taskEstimateSchema.nullable().default(null),
  points: taskPointsSchema.nullable().default(null),
})

export const updateTaskTemplateRequestSchema = z
  .object({
    name: templateNameSchema.optional(),
    titlePrefix: titlePrefixSchema.optional(),
    description: taskDescriptionSchema.optional(),
    labelIds: labelIdsSchema.optional(),
    priority: taskPrioritySchema.optional(),
    estimateMinutes: taskEstimateSchema.nullable().optional(),
    points: taskPointsSchema.nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0)

export const createTaskFromTemplateRequestSchema = z.object({
  title: taskTitleSchema,
  description: taskDescriptionSchema.optional(),
  labelIds: labelIdsSchema.optional(),
  priority: taskPrioritySchema.optional(),
  estimateMinutes: taskEstimateSchema.nullable().optional(),
  points: taskPointsSchema.nullable().optional(),
  assigneeId: z.uuid().nullable().optional(),
  dueDate: z.iso.date().nullable().optional(),
  statusId: z.uuid().optional(),
  sprintId: z.uuid().nullable().optional(),
  parentId: z.uuid().nullable().optional(),
})

export const taskTemplateResponseSchema = z.object({
  template: taskTemplateSchema,
})

export const taskTemplatesResponseSchema = z.object({
  templates: z.array(taskTemplateSchema),
})
