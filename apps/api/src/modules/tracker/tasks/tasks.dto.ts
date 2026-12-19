import { createZodDto } from 'nestjs-zod'
import {
  createTaskRequestSchema,
  moveTaskRequestSchema,
  projectParamsSchema,
  taskDetailResponseSchema,
  taskParamsSchema,
  taskResponseSchema,
  tasksQuerySchema,
  tasksResponseSchema,
  updateTaskRequestSchema,
} from '@atrium/shared'

export class TasksParamsDto extends createZodDto(projectParamsSchema) {}

export class TaskParamsDto extends createZodDto(taskParamsSchema) {}

export class CreateTaskRequestDto extends createZodDto(createTaskRequestSchema) {}

export class MoveTaskRequestDto extends createZodDto(moveTaskRequestSchema) {}

export class UpdateTaskRequestDto extends createZodDto(updateTaskRequestSchema) {}

export class TaskResponseDto extends createZodDto(taskResponseSchema) {}

export class TaskDetailResponseDto extends createZodDto(taskDetailResponseSchema) {}

export class TasksQueryDto extends createZodDto(tasksQuerySchema) {}

export class TasksResponseDto extends createZodDto(tasksResponseSchema) {}
