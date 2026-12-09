import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { TaskFeedResponseDto } from './task-feed.dto'

export function TaskFeedTagDocs() {
  return ApiTags('Task feed')
}

export function TaskFeedListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({
      name: 'slug',
      description: 'The slug of the workspace.',
      example: 'my-team',
    }),
    ApiParam({
      name: 'key',
      description: 'The key of the project: 2 to 5 Latin capital letters.',
      example: 'WEB',
    }),
    ApiParam({
      name: 'number',
      description: 'The number of the task in its project: the `12` of `WEB-12`.',
      example: 12,
    }),
    ApiOperation({
      summary: 'Read the feed of a task',
      description:
        'The history events and the comments of the task in one list, the newest first, for everyone who can open the project, an archived one too. `limit` is 30 by default and at most 100; `cursor` is the `nextCursor` of the previous page, `nextCursor` is `null` on the last page. A status and an assignee of an event are the ones as they are now: a deleted status is `null` (the `category` of the event stays), and a person is found even after they left the workspace.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'A page of the feed of the task.',
      type: TaskFeedResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key, the number, `cursor` or `limit` is not valid: `details` maps the field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not a member of it, the workspace has no project with this key that the caller may see, or the project has no task with this number: the same answer for all.',
      type: ErrorResponseDto,
    }),
  )
}
