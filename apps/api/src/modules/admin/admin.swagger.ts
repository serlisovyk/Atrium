import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { AdminUsersResponseDto } from './admin.dto'

const NOT_ADMIN_DESCRIPTION =
  'The caller is not the server admin, or no admin is configured: the same answer for both.'

export function AdminTagDocs() {
  return ApiTags('Admin')
}

export function AdminListUsersDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List the accounts',
      description:
        'Only the server admin, the account whose email is `ADMIN_EMAIL`. Newest account first, paged by `page` and `pageSize`; `searchTerm` keeps the accounts whose email or name contains it in any letter case. Answers accounts only, never workspace data.',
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
      description: NOT_ADMIN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
