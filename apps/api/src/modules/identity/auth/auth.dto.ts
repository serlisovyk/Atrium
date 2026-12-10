import { createZodDto } from 'nestjs-zod'
import {
  authResponseSchema,
  loginRequestSchema,
  meResponseSchema,
  registerRequestSchema,
} from '@atrium/shared'

export class RegisterRequestDto extends createZodDto(registerRequestSchema) {}

export class LoginRequestDto extends createZodDto(loginRequestSchema) {}

export class AuthResponseDto extends createZodDto(authResponseSchema) {}

export class MeResponseDto extends createZodDto(meResponseSchema) {}
