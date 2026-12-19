import { createZodDto } from 'nestjs-zod'
import { healthResponseSchema } from '@atrium/shared'
import { systemHelloResponseSchema } from './system.schema'

export class SystemHelloResponseDto extends createZodDto(
  systemHelloResponseSchema,
) {}

export class SystemHealthResponseDto extends createZodDto(healthResponseSchema) {}
