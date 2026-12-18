import { createZodDto } from 'nestjs-zod'
import {
  projectMembersQuerySchema,
  projectMembersResponseSchema,
  projectParamsSchema,
} from '@atrium/shared'

export class ProjectMembersParamsDto extends createZodDto(projectParamsSchema) {}

export class ProjectMembersQueryDto extends createZodDto(
  projectMembersQuerySchema,
) {}

export class ProjectMembersResponseDto extends createZodDto(
  projectMembersResponseSchema,
) {}
