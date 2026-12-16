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
import { TaskResponseDto } from '../tasks.dto'
import { TrashResponseDto } from './task-trash.dto'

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

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const ARCHIVED_DESCRIPTION = 'The project is archived: `PROJECT_ARCHIVED`.'

const PROJECT_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key that the caller may see: the same answer for all.'

const NOT_IN_TRASH_DESCRIPTION = `${PROJECT_NOT_FOUND_DESCRIPTION} Or the project has no task with this number in its trash.`

const BAD_NUMBER_DESCRIPTION =
  'The key is not 2 to 5 Latin capital letters, or the number is not a positive integer.'

export function TaskTrashTagDocs() {
  return ApiTags('Task trash')
}

export function TaskTrashListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'List the deleted tasks of a project',
      description:
        'For everyone who can open the project, an archived one too. The newest deletion first. `purgeAt` is when the nightly job deletes the task for good: 30 days after `deletedAt`. A subtask that was deleted together with its parent is not listed, it is counted in `subtaskCount` of the parent; a subtask deleted on its own is listed on its own.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The tasks in the trash, empty when there are none.',
      type: TrashResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The key is not 2 to 5 Latin capital letters.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTrashRestoreDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Restore a deleted task',
      description:
        'For an owner or an admin, and for a member only a task they created. The task comes back with the same status and place, together with the subtasks that were deleted with it; a subtask deleted earlier on its own stays in the trash.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The restored task.',
      type: TaskResponseDto,
    }),
    ApiBadRequestResponse({
      description: BAD_NUMBER_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a guest, or a member who did not create the task.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_IN_TRASH_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${ARCHIVED_DESCRIPTION} Or the task is a subtask whose parent is in the trash: \`PARENT_IN_TRASH\`.`,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTrashDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Delete a task from the trash for good',
      description:
        'For an owner or an admin. The task is deleted for good with its subtasks, history and comments; it cannot be restored.',
    }),
    ApiNoContentResponse({ description: 'The task is deleted for good.' }),
    ApiBadRequestResponse({
      description: BAD_NUMBER_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a member or a guest.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_IN_TRASH_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTrashDeleteAllDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Empty the trash of a project',
      description:
        'For an owner or an admin. Every task in the trash is deleted for good; an empty trash is not an error.',
    }),
    ApiNoContentResponse({ description: 'The trash is empty.' }),
    ApiBadRequestResponse({
      description: 'The key is not 2 to 5 Latin capital letters.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a member or a guest.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
