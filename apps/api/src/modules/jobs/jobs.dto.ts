import { createZodDto } from 'nestjs-zod'
import {
  adminJobParamsSchema,
  adminJobRunResponseSchema,
  adminJobsResponseSchema,
} from '@atrium/shared'

export class AdminJobParamsDto extends createZodDto(adminJobParamsSchema) {}

export class AdminJobsResponseDto extends createZodDto(adminJobsResponseSchema) {}

export class AdminJobRunResponseDto extends createZodDto(
  adminJobRunResponseSchema,
) {}
