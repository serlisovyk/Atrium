import { createZodDto } from 'nestjs-zod'
import { pageQuerySchema, trashResponseSchema } from '@atrium/shared'

export class TaskTrashQueryDto extends createZodDto(pageQuerySchema) {}

export class TrashResponseDto extends createZodDto(trashResponseSchema) {}
