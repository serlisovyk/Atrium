import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { CreateInviteResponseDto, InvitesResponseDto } from './invites.dto'

const SLUG_PARAM = {
  name: 'slug',
  description: 'The slug of the workspace.',
  example: 'my-team',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const WORKSPACE_NOT_FOUND_DESCRIPTION =
  'There is no such workspace or the caller is not a member of it: the same answer for both.'

const FORBIDDEN_DESCRIPTION =
  'The caller is a member or a guest, or an admin asking for the role `admin`.'

export function InvitesTagDocs() {
  return ApiTags('Invites')
}

export function InvitesCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Create an invite link',
      description:
        'For an owner or an admin. The owner invites as `admin`, `member` or `guest`, an admin as `member` or `guest`. `expiresInDays` is 1, 7 (the default) or 30; `maxUses` is 1 (the default) or `null` for unlimited. The `token` is in this answer only, the API keeps its hash: the web app builds `/invite/<token>` from it.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The invite and its token, shown once.',
      type: CreateInviteResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The role is missing, `owner` or unknown, or the days or the uses are not one of the presets; `details` maps the field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: WORKSPACE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function InvitesListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'List the active invite links',
      description:
        'For an owner or an admin. Newest first; a link that is revoked, expired or used up is not listed. Never carries a token.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The active invites.',
      type: InvitesResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: WORKSPACE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function InvitesRevokeDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam({ name: 'id', description: 'The id of the invite.' }),
    ApiOperation({
      summary: 'Revoke an invite link',
      description:
        'For an owner or an admin; an admin cannot revoke a link of the role `admin`. Members who already joined by the link stay.',
    }),
    ApiNoContentResponse({ description: 'The invite is revoked.' }),
    ApiBadRequestResponse({
      description: 'The invite id is not a uuid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not a member of it, or the workspace has no active invite with this id.',
      type: ErrorResponseDto,
    }),
  )
}
