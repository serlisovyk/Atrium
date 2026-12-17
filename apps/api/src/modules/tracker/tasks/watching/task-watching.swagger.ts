import { applyDecorators } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ErrorResponseDto } from '@common/errors'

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

const NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, the workspace has no project with this key that the caller may see, or the project has no task with this number (a task in the trash too): the same answer for all.'

const BAD_REQUEST_DESCRIPTION = 'A path parameter is malformed.'

export function TaskWatchingTagDocs() {
  return ApiTags('Task watchers')
}

export function TaskWatchingWatchDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Watch a task',
      description:
        'The caller hears about the comments and the status changes of the task. Watching again is `204` too, and so is watching after an unwatch: it is the one thing that undoes it. For everyone who can open the project, an archived one too; a guest watches only the tasks of their projects.',
    }),
    ApiNoContentResponse({ description: 'The caller watches the task.' }),
    ApiBadRequestResponse({
      description: BAD_REQUEST_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskWatchingUnwatchDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Stop watching a task',
      description:
        'The caller no longer hears about the comments and the status changes of the task, even when it is theirs; being assigned still tells them. The choice is remembered: a comment, an assignment or the creation of the task does not make the caller watch it again, only `PUT` does. Unwatching a task that was not watched is `204` too and is remembered the same way.',
    }),
    ApiNoContentResponse({ description: 'The caller does not watch the task.' }),
    ApiBadRequestResponse({
      description: BAD_REQUEST_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
