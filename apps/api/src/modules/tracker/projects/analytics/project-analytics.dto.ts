import { createZodDto } from 'nestjs-zod'
import {
  projectAnalyticsQuerySchema,
  projectAnalyticsResponseSchema,
  projectParamsSchema,
  projectWorkloadResponseSchema,
} from '@atrium/shared'

export class ProjectAnalyticsParamsDto extends createZodDto(projectParamsSchema) {}

export class ProjectAnalyticsQueryDto extends createZodDto(
  projectAnalyticsQuerySchema,
) {}

export class ProjectAnalyticsResponseDto extends createZodDto(
  projectAnalyticsResponseSchema,
) {}

export class ProjectWorkloadResponseDto extends createZodDto(
  projectWorkloadResponseSchema,
) {}
