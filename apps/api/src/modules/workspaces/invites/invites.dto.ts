import { createZodDto } from 'nestjs-zod'
import {
  acceptInviteResponseSchema,
  createInviteRequestSchema,
  createInviteResponseSchema,
  inviteParamsSchema,
  invitePreviewResponseSchema,
  inviteTokenParamsSchema,
  invitesResponseSchema,
  pageQuerySchema,
} from '@atrium/shared'

export class CreateInviteRequestDto extends createZodDto(
  createInviteRequestSchema,
) {}

export class CreateInviteResponseDto extends createZodDto(
  createInviteResponseSchema,
) {}

export class InviteParamsDto extends createZodDto(inviteParamsSchema) {}

export class InvitesQueryDto extends createZodDto(pageQuerySchema) {}

export class InvitesResponseDto extends createZodDto(invitesResponseSchema) {}

export class InviteTokenParamsDto extends createZodDto(inviteTokenParamsSchema) {}

export class InvitePreviewResponseDto extends createZodDto(
  invitePreviewResponseSchema,
) {}

export class AcceptInviteResponseDto extends createZodDto(
  acceptInviteResponseSchema,
) {}
