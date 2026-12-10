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
import { TaskCommentResponseDto, TaskCommentsResponseDto } from './task-comments.dto'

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

const COMMENT_ID_PARAM = {
  name: 'commentId',
  description: 'The id of the comment.',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const ARCHIVED_DESCRIPTION = 'The project is archived: `PROJECT_ARCHIVED`.'

const TASK_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, the workspace has no project with this key that the caller may see, or the project has no task with this number: the same answer for all.'

const COMMENT_NOT_FOUND_DESCRIPTION = `${TASK_NOT_FOUND_DESCRIPTION} Or the task has no comment with this id.`

const TEXT_DESCRIPTION =
  'The `body` is missing, empty after trimming or over 10 000 characters (`details` maps `body` to its code), or a path parameter is malformed.'

export function TaskCommentsTagDocs() {
  return ApiTags('Task comments')
}

export function TaskCommentsListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'List the comments of a task',
      description:
        'For everyone who can open the project, an archived one too. The oldest comment first, `page` from 1 and `pageSize` up to 100 (50 by default); a page past the end is empty. `total` counts every comment of the task.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'A page of the comments of the task.',
      type: TaskCommentsResponseDto,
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

export function TaskCommentsCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Comment on a task',
      description:
        'For everyone who can open the project: a guest comments in the projects they were added to. The text is markdown, trimmed, 1 to 10 000 characters.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new comment, never edited.',
      type: TaskCommentResponseDto,
    }),
    ApiBadRequestResponse({
      description: TEXT_DESCRIPTION,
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
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskCommentsUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiParam(COMMENT_ID_PARAM),
    ApiOperation({
      summary: 'Change a comment',
      description:
        'Only its author, a role does not matter. A changed text sets `editedAt`, the mark "edited"; the same text changes nothing and sends no event.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The comment.',
      type: TaskCommentResponseDto,
    }),
    ApiBadRequestResponse({
      description: TEXT_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is not the author of the comment.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: COMMENT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskCommentsDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiParam(COMMENT_ID_PARAM),
    ApiOperation({
      summary: 'Delete a comment',
      description:
        'For its author, and for an owner or an admin whoever wrote it. The comment is deleted for good: nothing stays in its place.',
    }),
    ApiNoContentResponse({ description: 'The comment is deleted.' }),
    ApiBadRequestResponse({
      description: 'A path parameter is malformed.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description:
        'The caller is neither the author of the comment nor an owner or an admin.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: COMMENT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
