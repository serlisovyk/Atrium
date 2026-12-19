import { createZodDto } from 'nestjs-zod'
import {
  createTaskFromTemplateRequestSchema,
  createTaskTemplateRequestSchema,
  projectParamsSchema,
  taskResponseSchema,
  taskTemplateParamsSchema,
  taskTemplateResponseSchema,
  taskTemplatesResponseSchema,
  updateTaskTemplateRequestSchema,
} from '@atrium/shared'

export class TaskTemplatesParamsDto extends createZodDto(projectParamsSchema) {}

export class TaskTemplateParamsDto extends createZodDto(taskTemplateParamsSchema) {}

export class CreateTaskTemplateRequestDto extends createZodDto(
  createTaskTemplateRequestSchema,
) {}

export class UpdateTaskTemplateRequestDto extends createZodDto(
  updateTaskTemplateRequestSchema,
) {}

export class CreateTaskFromTemplateRequestDto extends createZodDto(
  createTaskFromTemplateRequestSchema,
) {}

export class TaskTemplateResponseDto extends createZodDto(
  taskTemplateResponseSchema,
) {}

export class TaskTemplatesResponseDto extends createZodDto(
  taskTemplatesResponseSchema,
) {}

export class TaskFromTemplateResponseDto extends createZodDto(taskResponseSchema) {}
