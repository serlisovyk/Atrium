import { createZodDto } from 'nestjs-zod'
import { boardQuerySchema, boardResponseSchema } from '@atrium/shared'

export class BoardQueryDto extends createZodDto(boardQuerySchema) {}

export class BoardResponseDto extends createZodDto(boardResponseSchema) {}
