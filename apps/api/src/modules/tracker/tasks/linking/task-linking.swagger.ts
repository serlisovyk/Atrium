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
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { TaskLinksResponseDto } from './task-linking.dto'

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

const LINK_ID_PARAM = {
  name: 'linkId',
  description: 'The id of the link, as the links of a task give it.',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const ARCHIVED_DESCRIPTION =
  'The project of the task, or of the other task, is archived: `PROJECT_ARCHIVED`.'

const FORBIDDEN_DESCRIPTION =
  'A guest may change the links only of a task assigned to them, and only to a task of the same project.'

const TASK_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, the workspace has no project with this key that the caller may see, or the project has no task with this number: the same answer for all.'

export function TaskLinkingTagDocs() {
  return ApiTags('Task links')
}

export function TaskLinkingCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Link a task to another task',
      description:
        'The task of the path is the source: `blocks` makes it block the target, `duplicates` makes it a duplicate of the target, `relates` is symmetric and stored once. The target is given by its key (`WEB-12`) and may be in another project of the workspace that the caller sees. The link is written to the history of both tasks and both are refreshed for everyone who watches their projects.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The links of the source task, grouped.',
      type: TaskLinksResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The `type` is unknown or the `taskKey` is not a task key (`details` maps the field to its code), or a path parameter is malformed.',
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
      description: `${TASK_NOT_FOUND_DESCRIPTION} Or the target task is not found or not visible to the caller.`,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${ARCHIVED_DESCRIPTION} Or the tasks are already linked this way, a relation from either side: \`taskKey: ALREADY_LINKED\`.`,
      type: ErrorResponseDto,
    }),
    ApiUnprocessableEntityResponse({
      description:
        'The target is the task itself (`taskKey: SAME_TASK`), or the link would make tasks block each other in a circle of any length (`taskKey: LINK_CYCLE`).',
      type: ErrorResponseDto,
    }),
  )
}

export function TaskLinkingDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiParam(LINK_ID_PARAM),
    ApiOperation({
      summary: 'Remove a link of a task',
      description:
        'The link may be removed from either of its tasks. It is written to the history of both tasks and both are refreshed for everyone who watches their projects.',
    }),
    ApiNoContentResponse({ description: 'The link is removed.' }),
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
      description: `${TASK_NOT_FOUND_DESCRIPTION} Or the task has no such link, or the other task of the link is not visible to the caller.`,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
