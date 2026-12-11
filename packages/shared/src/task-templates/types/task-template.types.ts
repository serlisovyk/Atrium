import type { z } from 'zod'
import type {
  createTaskFromTemplateRequestSchema,
  createTaskTemplateRequestSchema,
  taskTemplateResponseSchema,
  taskTemplateSchema,
  taskTemplatesResponseSchema,
  updateTaskTemplateRequestSchema,
} from '@/task-templates/schemas'

export type TaskTemplate = z.infer<typeof taskTemplateSchema>

export type CreateTaskTemplateRequest = z.infer<
  typeof createTaskTemplateRequestSchema
>

export type UpdateTaskTemplateRequest = z.infer<
  typeof updateTaskTemplateRequestSchema
>

export type CreateTaskFromTemplateRequest = z.infer<
  typeof createTaskFromTemplateRequestSchema
>

export type TaskTemplateResponse = z.infer<typeof taskTemplateResponseSchema>

export type TaskTemplatesResponse = z.infer<typeof taskTemplatesResponseSchema>
