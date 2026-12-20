import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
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
import { RateLimitDocs } from '@common/throttler'
import {
  SLUG_PARAM,
  UNAUTHORIZED_DESCRIPTION,
  WORKSPACE_NOT_FOUND_DESCRIPTION,
} from '@shared/constants'
import {
  AcceptInviteResponseDto,
  CreateInviteResponseDto,
  InvitePreviewResponseDto,
  InvitesResponseDto,
} from './invites.dto'

const TOKEN_PARAM = {
  name: 'token',
  description: 'The token of the invite link, shown once when the link was created.',
} as const

const INVALID_LINK_DESCRIPTION =
  'The link is unknown, revoked, expired or used up: one answer for all four, with no data of the workspace.'

const BAD_TOKEN_DESCRIPTION = 'The token is empty or longer than 128 characters.'

const INVITE_FORBIDDEN_DESCRIPTION =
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
      description: INVITE_FORBIDDEN_DESCRIPTION,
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
        'For an owner or an admin. Newest first, in pages of `pageSize` (1 to 100, 50 by default) from `page`; `total` counts every active link, a page past the end is empty. A link that is revoked, expired or used up is not listed. Never carries a token.',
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
      description: INVITE_FORBIDDEN_DESCRIPTION,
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
      description: INVITE_FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not a member of it, or the workspace has no active invite with this id.',
      type: ErrorResponseDto,
    }),
  )
}

export function InviteLinkPreviewDocs() {
  return applyDecorators(
    ApiParam(TOKEN_PARAM),
    ApiOperation({
      summary: 'Look at an invite link',
      description:
        'A public endpoint, so the page of the link can show where it leads before the person signs in. Answers the name of the workspace and the role the link gives. The access token is optional: a missing or invalid one is a guest, never a 401. For a signed-in member of the workspace the answer also carries its slug, whatever the state of the link, so the page can send them in; nobody else gets the slug.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description:
        'The workspace name and the role of the link; the slug only for a member of the workspace.',
      type: InvitePreviewResponseDto,
    }),
    ApiBadRequestResponse({
      description: BAD_TOKEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: INVALID_LINK_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    RateLimitDocs(),
  )
}

export function InviteLinkAcceptDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(TOKEN_PARAM),
    ApiOperation({
      summary: 'Join a workspace by an invite link',
      description:
        'For a signed-in user. A new member joins with the role of the link and the link spends one use. A person who is already a member gets the slug and nothing changes: not the role, not the uses, even when the link is used up since.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The slug of the workspace the person now belongs to.',
      type: AcceptInviteResponseDto,
    }),
    ApiBadRequestResponse({
      description: BAD_TOKEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: INVALID_LINK_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        'The workspace holds the most members: code `WORKSPACE_MEMBERS_LIMIT`.',
      type: ErrorResponseDto,
    }),
    RateLimitDocs(),
  )
}
