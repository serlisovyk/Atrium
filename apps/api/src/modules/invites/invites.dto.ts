import { createZodDto } from 'nestjs-zod'
import {
  createInviteRequestSchema,
  createInviteResponseSchema,
  inviteParamsSchema,
  invitesResponseSchema,
} from '@atrium/shared'

export class CreateInviteRequestDto extends createZodDto(
  createInviteRequestSchema,
) {}

export class CreateInviteResponseDto extends createZodDto(
  createInviteResponseSchema,
) {}

export class InviteParamsDto extends createZodDto(inviteParamsSchema) {}

export class InvitesResponseDto extends createZodDto(invitesResponseSchema) {}
