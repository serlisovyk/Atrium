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
  ARCHIVED_DESCRIPTION,
  KEY_PARAM,
  SLUG_PARAM,
  TASK_NUMBER_PARAM,
  UNAUTHORIZED_DESCRIPTION,
  TASK_NOT_FOUND_DESCRIPTION,
} from '@shared/constants'
import {
  TimeEntriesResponseDto,
  TimeEntryResponseDto,
} from './task-time-entries.dto'

const ENTRY_ID_PARAM = {
  name: 'entryId',
  description: 'The id of the time entry.',
} as const

const ENTRY_NOT_FOUND_DESCRIPTION = `${TASK_NOT_FOUND_DESCRIPTION} Or the task has no time entry with this id.`

const BODY_DESCRIPTION =
  '`date` is not a calendar day (`YYYY-MM-DD`), `minutes` is not a whole number from 1 to 1440, `note` is over 500 characters, or a path parameter is malformed (`details` maps the field to its code).'

const TIME_ENTRY_FORBIDDEN_DESCRIPTION =
  'A guest who is not the assignee of the task, or the caller is not the author of the entry: an owner and an admin may not change the entry of someone else either.'

export function TaskTimeEntriesTagDocs() {
  return ApiTags('Time entries')
}

export function TaskTimeEntriesListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(TASK_NUMBER_PARAM),
    ApiOperation({
      summary: 'List the time entries of a task',
      description:
        'For everyone who can open the project, an archived one too. The newest day first, then the newest record; every author. In pages of `pageSize` (1 to 100, 50 by default) from `page`; `total` counts every entry of the task, a page past the end is empty. An author is `{ id, name }`, found by account, so a person who left the workspace keeps their name; `null` only when the account is gone.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The time entries of the task.',
      type: TimeEntriesResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The key, the number, `page` or `pageSize` is not valid.',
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
    ApiParam(TASK_NUMBER_PARAM),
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
      description: TIME_ENTRY_FORBIDDEN_DESCRIPTION,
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
    ApiParam(TASK_NUMBER_PARAM),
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
      description: TIME_ENTRY_FORBIDDEN_DESCRIPTION,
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
    ApiParam(TASK_NUMBER_PARAM),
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
      description: TIME_ENTRY_FORBIDDEN_DESCRIPTION,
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
