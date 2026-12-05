import { createZodDto } from 'nestjs-zod'
import { adminUsersQuerySchema, adminUsersResponseSchema } from '@atrium/shared'

export class AdminUsersQueryDto extends createZodDto(adminUsersQuerySchema) {}

export class AdminUsersResponseDto extends createZodDto(adminUsersResponseSchema) {}
