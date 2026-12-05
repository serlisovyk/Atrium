import { createZodDto } from 'nestjs-zod'
import { registerRequestSchema, registerResponseSchema } from '@atrium/shared'

export class RegisterRequestDto extends createZodDto(registerRequestSchema) {}

export class RegisterResponseDto extends createZodDto(registerResponseSchema) {}
