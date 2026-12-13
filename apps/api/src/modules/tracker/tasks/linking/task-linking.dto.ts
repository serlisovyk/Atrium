import { createZodDto } from 'nestjs-zod'
import {
  createTaskLinkRequestSchema,
  taskLinkParamsSchema,
  taskLinksResponseSchema,
  taskParamsSchema,
} from '@atrium/shared'

export class TaskLinksParamsDto extends createZodDto(taskParamsSchema) {}

export class TaskLinkParamsDto extends createZodDto(taskLinkParamsSchema) {}

export class CreateTaskLinkRequestDto extends createZodDto(
  createTaskLinkRequestSchema,
) {}

export class TaskLinksResponseDto extends createZodDto(taskLinksResponseSchema) {}
