import { createZodDto } from 'nestjs-zod'
import {
  accountResponseSchema,
  changePasswordRequestSchema,
  setAvatarRequestSchema,
  updateAccountRequestSchema,
} from '@atrium/shared'

export class ChangePasswordRequestDto extends createZodDto(
  changePasswordRequestSchema,
) {}

export class UpdateAccountRequestDto extends createZodDto(
  updateAccountRequestSchema,
) {}

export class SetAvatarRequestDto extends createZodDto(setAvatarRequestSchema) {}

export class AccountResponseDto extends createZodDto(accountResponseSchema) {}
