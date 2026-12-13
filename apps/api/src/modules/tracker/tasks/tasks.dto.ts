import { createZodDto } from 'nestjs-zod'
import {
  boardQuerySchema,
  boardResponseSchema,
  createTaskRequestSchema,
  moveTaskRequestSchema,
  myTasksResponseSchema,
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

export class BoardQueryDto extends createZodDto(boardQuerySchema) {}

export class BoardResponseDto extends createZodDto(boardResponseSchema) {}

export class TaskResponseDto extends createZodDto(taskResponseSchema) {}

export class TaskDetailResponseDto extends createZodDto(taskDetailResponseSchema) {}

export class TasksQueryDto extends createZodDto(tasksQuerySchema) {}

export class TasksResponseDto extends createZodDto(tasksResponseSchema) {}

export class MyTasksResponseDto extends createZodDto(myTasksResponseSchema) {}
