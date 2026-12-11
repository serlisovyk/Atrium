import { createZodDto } from 'nestjs-zod'
import {
  burndownQuerySchema,
  burndownResponseSchema,
  velocityResponseSchema,
} from '@atrium/shared'

export class BurndownQueryDto extends createZodDto(burndownQuerySchema) {}

export class BurndownResponseDto extends createZodDto(burndownResponseSchema) {}

export class VelocityResponseDto extends createZodDto(velocityResponseSchema) {}
