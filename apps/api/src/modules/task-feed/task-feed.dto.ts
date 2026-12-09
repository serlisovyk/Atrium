import { createZodDto } from 'nestjs-zod'
import {
  taskFeedQuerySchema,
  taskFeedResponseSchema,
  taskParamsSchema,
} from '@atrium/shared'

export class TaskFeedParamsDto extends createZodDto(taskParamsSchema) {}

export class TaskFeedQueryDto extends createZodDto(taskFeedQuerySchema) {}

export class TaskFeedResponseDto extends createZodDto(taskFeedResponseSchema) {}
