import { createZodDto } from 'nestjs-zod'
import {
  projectParamsSchema,
  sprintParamsSchema,
  sprintTimeReportQuerySchema,
  timeReportQuerySchema,
  timeReportResponseSchema,
} from '@atrium/shared'

export class TimeReportParamsDto extends createZodDto(projectParamsSchema) {}

export class SprintTimeReportParamsDto extends createZodDto(sprintParamsSchema) {}

export class SprintTimeReportQueryDto extends createZodDto(
  sprintTimeReportQuerySchema,
) {}

export class TimeReportQueryDto extends createZodDto(timeReportQuerySchema) {}

export class TimeReportResponseDto extends createZodDto(timeReportResponseSchema) {}
