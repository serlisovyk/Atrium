import { createZodDto } from 'nestjs-zod'
import {
  createStatusRequestSchema,
  deleteStatusQuerySchema,
  projectParamsSchema,
  statusParamsSchema,
  statusPositionRequestSchema,
  statusResponseSchema,
  statusesResponseSchema,
  updateStatusRequestSchema,
} from '@atrium/shared'

export class StatusesParamsDto extends createZodDto(projectParamsSchema) {}

export class StatusParamsDto extends createZodDto(statusParamsSchema) {}

export class CreateStatusRequestDto extends createZodDto(
  createStatusRequestSchema,
) {}

export class UpdateStatusRequestDto extends createZodDto(
  updateStatusRequestSchema,
) {}

export class StatusPositionRequestDto extends createZodDto(
  statusPositionRequestSchema,
) {}

export class DeleteStatusQueryDto extends createZodDto(deleteStatusQuerySchema) {}

export class StatusResponseDto extends createZodDto(statusResponseSchema) {}

export class StatusesResponseDto extends createZodDto(statusesResponseSchema) {}
