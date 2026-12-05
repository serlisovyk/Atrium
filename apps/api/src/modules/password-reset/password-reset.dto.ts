import { createZodDto } from 'nestjs-zod'
import {
  passwordResetLinkResponseSchema,
  passwordResetStatusResponseSchema,
  resetPasswordRequestSchema,
} from '@atrium/shared'

export class ResetPasswordRequestDto extends createZodDto(
  resetPasswordRequestSchema,
) {}

export class PasswordResetLinkResponseDto extends createZodDto(
  passwordResetLinkResponseSchema,
) {}

export class PasswordResetStatusResponseDto extends createZodDto(
  passwordResetStatusResponseSchema,
) {}
