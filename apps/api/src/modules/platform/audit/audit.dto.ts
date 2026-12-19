import { createZodDto } from 'nestjs-zod'
import { auditEventsQuerySchema, auditEventsResponseSchema } from '@atrium/shared'

export class AuditEventsQueryDto extends createZodDto(auditEventsQuerySchema) {}

export class AuditEventsResponseDto extends createZodDto(
  auditEventsResponseSchema,
) {}
