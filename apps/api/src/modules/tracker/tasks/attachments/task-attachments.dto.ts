import { createZodDto } from 'nestjs-zod'
import {
  createTaskAttachmentRequestSchema,
  taskAttachmentParamsSchema,
  taskAttachmentResponseSchema,
  taskAttachmentsResponseSchema,
  taskParamsSchema,
} from '@atrium/shared'

export class TaskAttachmentsParamsDto extends createZodDto(taskParamsSchema) {}

export class TaskAttachmentParamsDto extends createZodDto(
  taskAttachmentParamsSchema,
) {}

export class CreateTaskAttachmentRequestDto extends createZodDto(
  createTaskAttachmentRequestSchema,
) {}

export class TaskAttachmentResponseDto extends createZodDto(
  taskAttachmentResponseSchema,
) {}

export class TaskAttachmentsResponseDto extends createZodDto(
  taskAttachmentsResponseSchema,
) {}
