import { createZodDto } from 'nestjs-zod'
import {
  adminUserParamsSchema,
  adminUserResponseSchema,
  adminUsersQuerySchema,
  adminUsersResponseSchema,
  auditEventsQuerySchema,
  auditEventsResponseSchema,
  banUserRequestSchema,
} from '@atrium/shared'

export class AdminUsersQueryDto extends createZodDto(adminUsersQuerySchema) {}

export class AuditEventsQueryDto extends createZodDto(auditEventsQuerySchema) {}

export class AuditEventsResponseDto extends createZodDto(
  auditEventsResponseSchema,
) {}

export class AdminUserParamsDto extends createZodDto(adminUserParamsSchema) {}

export class BanUserRequestDto extends createZodDto(banUserRequestSchema) {}

export class AdminUsersResponseDto extends createZodDto(adminUsersResponseSchema) {}

export class AdminUserResponseDto extends createZodDto(adminUserResponseSchema) {}
