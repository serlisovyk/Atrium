import { createZodDto } from 'nestjs-zod'
import { changePasswordRequestSchema } from '@atrium/shared'

export class ChangePasswordRequestDto extends createZodDto(
  changePasswordRequestSchema,
) {}
