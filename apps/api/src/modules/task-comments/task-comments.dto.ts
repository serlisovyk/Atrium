import { createZodDto } from 'nestjs-zod'
import {
  taskCommentParamsSchema,
  taskCommentRequestSchema,
  taskCommentResponseSchema,
  taskCommentsQuerySchema,
  taskCommentsResponseSchema,
  taskParamsSchema,
} from '@atrium/shared'

export class TaskCommentsParamsDto extends createZodDto(taskParamsSchema) {}

export class TaskCommentParamsDto extends createZodDto(taskCommentParamsSchema) {}

export class TaskCommentsQueryDto extends createZodDto(taskCommentsQuerySchema) {}

export class TaskCommentRequestDto extends createZodDto(taskCommentRequestSchema) {}

export class TaskCommentResponseDto extends createZodDto(
  taskCommentResponseSchema,
) {}

export class TaskCommentsResponseDto extends createZodDto(
  taskCommentsResponseSchema,
) {}
