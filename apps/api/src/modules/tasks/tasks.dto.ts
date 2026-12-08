import { createZodDto } from 'nestjs-zod'
import {
  projectParamsSchema,
  taskParamsSchema,
  taskResponseSchema,
  tasksResponseSchema,
} from '@atrium/shared'

export class TasksParamsDto extends createZodDto(projectParamsSchema) {}

export class TaskParamsDto extends createZodDto(taskParamsSchema) {}

export class TaskResponseDto extends createZodDto(taskResponseSchema) {}

export class TasksResponseDto extends createZodDto(tasksResponseSchema) {}
