import { createZodDto } from 'nestjs-zod'
import { taskParamsSchema } from '@atrium/shared'

export class TaskWatchParamsDto extends createZodDto(taskParamsSchema) {}
