import { createZodDto } from 'nestjs-zod'
import { projectParamsSchema, statusesResponseSchema } from '@atrium/shared'

export class StatusesParamsDto extends createZodDto(projectParamsSchema) {}

export class StatusesResponseDto extends createZodDto(statusesResponseSchema) {}
