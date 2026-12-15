import { createZodDto } from 'nestjs-zod'
import { trashResponseSchema } from '@atrium/shared'

export class TrashResponseDto extends createZodDto(trashResponseSchema) {}
