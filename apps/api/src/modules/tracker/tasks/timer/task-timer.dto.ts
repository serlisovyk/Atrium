import { createZodDto } from 'nestjs-zod'
import {
  startTimerRequestSchema,
  startTimerResponseSchema,
  stopTimerResponseSchema,
  taskParamsSchema,
  timerResponseSchema,
} from '@atrium/shared'

export class TaskTimerParamsDto extends createZodDto(taskParamsSchema) {}

export class StartTimerRequestDto extends createZodDto(startTimerRequestSchema) {}

export class TimerResponseDto extends createZodDto(timerResponseSchema) {}

export class StartTimerResponseDto extends createZodDto(startTimerResponseSchema) {}

export class StopTimerResponseDto extends createZodDto(stopTimerResponseSchema) {}
