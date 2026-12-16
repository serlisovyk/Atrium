import { createZodDto } from 'nestjs-zod'
import {
  savedProjectParamsSchema,
  savedQuerySchema,
  savedResponseSchema,
  savedTaskParamsSchema,
} from '@atrium/shared'

export class SavedQueryDto extends createZodDto(savedQuerySchema) {}

export class SavedTaskParamsDto extends createZodDto(savedTaskParamsSchema) {}

export class SavedProjectParamsDto extends createZodDto(savedProjectParamsSchema) {}

export class SavedResponseDto extends createZodDto(savedResponseSchema) {}
