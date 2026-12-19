import { createZodDto } from 'nestjs-zod'
import {
  createTimeEntryRequestSchema,
  pageQuerySchema,
  taskParamsSchema,
  timeEntriesResponseSchema,
  timeEntryParamsSchema,
  timeEntryResponseSchema,
  updateTimeEntryRequestSchema,
} from '@atrium/shared'

export class TaskTimeEntriesParamsDto extends createZodDto(taskParamsSchema) {}

export class TaskTimeEntryParamsDto extends createZodDto(timeEntryParamsSchema) {}

export class TaskTimeEntriesQueryDto extends createZodDto(pageQuerySchema) {}

export class CreateTimeEntryRequestDto extends createZodDto(
  createTimeEntryRequestSchema,
) {}

export class UpdateTimeEntryRequestDto extends createZodDto(
  updateTimeEntryRequestSchema,
) {}

export class TimeEntryResponseDto extends createZodDto(timeEntryResponseSchema) {}

export class TimeEntriesResponseDto extends createZodDto(
  timeEntriesResponseSchema,
) {}
