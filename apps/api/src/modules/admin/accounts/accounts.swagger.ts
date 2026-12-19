import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { PasswordResetLinkResponseDto } from '@modules/identity/password-reset'
import { AuditEventsResponseDto } from '@modules/platform/audit'
import { ErrorResponseDto } from '@common/errors'
import { ADMIN_SWAGGER_TAG, NOT_ADMIN_DESCRIPTION } from '../admin.constants'
import { AdminUserResponseDto, AdminUsersResponseDto } from './accounts.dto'

const ACCOUNT_NOT_FOUND_DESCRIPTION = `${NOT_ADMIN_DESCRIPTION} For a ban, an unban or a reset link it is also the answer for an unknown account.`

const ID_PARAM = { name: 'id', description: 'The id of the account.' } as const

export function AdminTagDocs() {
  return ApiTags(ADMIN_SWAGGER_TAG)
}

export function AdminListUsersDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List the accounts',
      description:
        'Only a server admin, an account whose email is in `ADMIN_EMAILS`. Newest account first, paged by `page` and `pageSize`; `searchTerm` keeps the accounts whose email or name contains it in any letter case. Answers accounts only, never workspace data.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description:
        'A page of accounts with the ban state of each and the total that matches.',
      type: AdminUsersResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A query parameter fails its rule; `details` maps it to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: ACCOUNT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function AdminListAuditDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List the audit log of the accounts',
      description:
        'Only a server admin. The account events (a password change, logging out everywhere, a reset link made and used, a ban and an unban), newest first, paged by `page` and `pageSize`. Filters, all optional and combined: `searchTerm` (a part of the name or the email of the actor or the target, or of the details, in any letter case), `type` (event types separated by a comma), `actorId`, `from` and `to` (days `YYYY-MM-DD` in UTC, both included; `from` after `to` is a 400). `total` counts the found events. An event names its actor and its target and holds the reason of a ban; it never holds a password, a token or a link. Workspace events are not listed.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description:
        'A page of events with the account of each actor and target (null if it no longer exists) and the total.',
      type: AuditEventsResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A query parameter fails its rule; `details` maps it to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_ADMIN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function AdminBanUserDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Ban an account',
      description:
        'Only a server admin. Stores the time and the reason of the ban and closes every session of the account in one transaction; an access token already issued lives out its 15 minutes. Banning a banned account replaces the reason and the time. The account cannot log in or refresh: its login answers like a wrong password.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The account with its ban time and reason.',
      type: AdminUserResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The id or the reason fails its rule (`details` maps the reason to a code), or the id is the admin own: `CANNOT_BAN_SELF`. Nothing changes.',
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description:
        'The target is another server admin, an email of `ADMIN_EMAILS`: `CANNOT_BAN_SERVER_ADMIN`. Nothing changes.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: ACCOUNT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function AdminUnbanUserDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Unban an account',
      description:
        'Only a server admin. Clears the time and the reason of the ban; an account that is not banned is answered the same and stays as it is. The sessions the ban closed stay closed: the user logs in again.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The account with no ban.',
      type: AdminUserResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The id is not an id.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: ACCOUNT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function AdminResetLinkDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Make a password reset link',
      description:
        'Only a server admin. Answers the `token` once, the API keeps only its hash: the web app builds `/reset/<token>` from it. The link works once for 24 hours and replaces the unused links of the account. A banned account may get one: the reset does not lift the ban. An account of `ADMIN_EMAILS` gets none: the console script `admin:reset-link <email>` makes its link.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The token, shown once, and when the link expires.',
      type: PasswordResetLinkResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The id is not an id.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description:
        'The target is an account of `ADMIN_EMAILS`: `CANNOT_RESET_ADMIN_LINK`.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: ACCOUNT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
