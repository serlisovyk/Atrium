import { createZodDto } from 'nestjs-zod'
import {
  createTaskRequestSchema,
  projectParamsSchema,
  taskParamsSchema,
  taskResponseSchema,
  tasksResponseSchema,
  updateTaskRequestSchema,
} from '@atrium/shared'

export class TasksParamsDto extends createZodDto(projectParamsSchema) {}

export class TaskParamsDto extends createZodDto(taskParamsSchema) {}

export class CreateTaskRequestDto extends createZodDto(createTaskRequestSchema) {}

export class UpdateTaskRequestDto extends createZodDto(updateTaskRequestSchema) {}

export class TaskResponseDto extends createZodDto(taskResponseSchema) {}

export class TasksResponseDto extends createZodDto(tasksResponseSchema) {}
