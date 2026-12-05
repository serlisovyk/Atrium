import { createZodDto } from 'nestjs-zod'
import {
  memberParamsSchema,
  memberResponseSchema,
  membersResponseSchema,
  updateMemberRequestSchema,
} from '@atrium/shared'

export class MemberParamsDto extends createZodDto(memberParamsSchema) {}

export class UpdateMemberRequestDto extends createZodDto(
  updateMemberRequestSchema,
) {}

export class MemberResponseDto extends createZodDto(memberResponseSchema) {}

export class MembersResponseDto extends createZodDto(membersResponseSchema) {}
