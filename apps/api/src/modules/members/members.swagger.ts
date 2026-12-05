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
import { MemberResponseDto, MembersResponseDto } from './members.dto'

const SLUG_PARAM = {
  name: 'slug',
  description: 'The slug of the workspace.',
  example: 'my-team',
} as const

const USER_ID_PARAM = {
  name: 'userId',
  description: 'The id of the member.',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const WORKSPACE_NOT_FOUND_DESCRIPTION =
  'There is no such workspace or the caller is not a member of it: the same answer for both.'

const MEMBER_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the user is not a member of this workspace.'

const FORBIDDEN_DESCRIPTION =
  'The role of the caller does not allow it: the owner and an equal role are untouchable, and an admin gives only `member` and `guest`.'

export function MembersTagDocs() {
  return ApiTags('Members')
}

export function MembersListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'List the members of a workspace',
      description:
        'Any member sees everybody. Sorted by role (owner, admin, member, guest), then by joining date, the oldest first.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The members with their roles.',
      type: MembersResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: WORKSPACE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function MembersUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(USER_ID_PARAM),
    ApiOperation({
      summary: 'Change the role of a member',
      description:
        'The owner gives `admin`, `member` or `guest` to anybody but themselves; an admin gives `member` or `guest` to a member or a guest. Nobody becomes owner, so a workspace always has exactly one.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The member with the new role.',
      type: MemberResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The user id is not a uuid, or the role is missing, `owner` or unknown; `details` maps the field to its code.',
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
      description: MEMBER_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function MembersRemoveDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(USER_ID_PARAM),
    ApiOperation({
      summary: 'Remove a member',
      description:
        'The owner removes anybody but themselves, an admin removes a member or a guest. Any member may remove themselves, the owner excepted. The account stays.',
    }),
    ApiNoContentResponse({ description: 'The member is removed.' }),
    ApiBadRequestResponse({
      description: 'The user id is not a uuid.',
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
      description: MEMBER_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: 'The owner removes themselves: code `OWNER_CANNOT_LEAVE`.',
      type: ErrorResponseDto,
    }),
  )
}

export function MembersLeaveDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Leave a workspace',
      description:
        'Removes the caller from the workspace, whatever their role but owner. The account stays.',
    }),
    ApiNoContentResponse({ description: 'The caller left the workspace.' }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: WORKSPACE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: 'The caller is the owner: code `OWNER_CANNOT_LEAVE`.',
      type: ErrorResponseDto,
    }),
  )
}
