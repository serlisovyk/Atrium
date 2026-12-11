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
import {
  TimeEntriesResponseDto,
  TimeEntryResponseDto,
} from './task-time-entries.dto'

const SLUG_PARAM = {
  name: 'slug',
  description: 'The slug of the workspace.',
  example: 'my-team',
} as const

const KEY_PARAM = {
  name: 'key',
  description: 'The key of the project: 2 to 5 Latin capital letters.',
  example: 'WEB',
} as const

const NUMBER_PARAM = {
  name: 'number',
  description: 'The number of the task in its project: the `12` of `WEB-12`.',
  example: 12,
} as const

const ENTRY_ID_PARAM = {
  name: 'entryId',
  description: 'The id of the time entry.',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const ARCHIVED_DESCRIPTION = 'The project is archived: `PROJECT_ARCHIVED`.'

const TASK_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, the workspace has no project with this key that the caller may see, or the project has no task with this number: the same answer for all.'

const ENTRY_NOT_FOUND_DESCRIPTION = `${TASK_NOT_FOUND_DESCRIPTION} Or the task has no time entry with this id.`

const BODY_DESCRIPTION =
  '`date` is not a calendar day (`YYYY-MM-DD`), `minutes` is not a whole number from 1 to 1440, `note` is over 500 characters, or a path parameter is malformed (`details` maps the field to its code).'

const FORBIDDEN_DESCRIPTION =
  'A guest who is not the assignee of the task, or the caller is not the author of the entry: an owner and an admin may not change the entry of someone else either.'

export function TaskTimeEntriesTagDocs() {
  return ApiTags('Time entries')
}

export function TaskTimeEntriesListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'List the time entries of a task',
      description:
        'For everyone who can open the project, an archived one too. The newest day first, then the newest record; every author. An author is `{ id, name }`, found by account, so a person who left the workspace keeps their name; `null` only when the account is gone.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The time entries of the task.',
      type: TimeEntriesResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The key or the number is not valid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: TASK_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTimeEntriesCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Log time on a task',
      description:
        'For an owner, an admin and a member on any task of the project, for a guest on a task they are the assignee of. The caller is the author. `date` is the day in the time zone of the client, sent as it is; `note` is optional.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new time entry.',
      type: TimeEntryResponseDto,
    }),
    ApiBadRequestResponse({
      description: BODY_DESCRIPTION,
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
      description: TASK_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTimeEntriesUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiParam(ENTRY_ID_PARAM),
    ApiOperation({
      summary: 'Change a time entry',
      description:
        'Only its author, and a guest only while they are the assignee of the task. At least one of `date`, `minutes` and `note`; a body that repeats the entry changes nothing and sends no event.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The time entry.',
      type: TimeEntryResponseDto,
    }),
    ApiBadRequestResponse({
      description: BODY_DESCRIPTION,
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
      description: ENTRY_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTimeEntriesDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiParam(ENTRY_ID_PARAM),
    ApiOperation({
      summary: 'Delete a time entry',
      description:
        'Only its author, and a guest only while they are the assignee of the task. The entry is deleted for good.',
    }),
    ApiNoContentResponse({ description: 'The time entry is deleted.' }),
    ApiBadRequestResponse({
      description: 'A path parameter is malformed.',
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
      description: ENTRY_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
