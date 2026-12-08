import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { TaskResponseDto, TasksResponseDto } from './tasks.dto'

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

const PARENT_OR_ASSIGNEE_DESCRIPTION =
  'The parent is not a task of this project, is a subtask itself or would make a task with subtasks a subtask: `INVALID_PARENT`. Or the assignee cannot see the project: `INVALID_ASSIGNEE`.'

const TASK_NOT_FOUND_DESCRIPTION = `${PROJECT_NOT_FOUND_DESCRIPTION} Or the project has no task with this number.`

export function TasksTagDocs() {
  return ApiTags('Tasks')
}

export function TasksListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'List the tasks of a project',
      description:
        'For everyone who can open the project, an archived one too. Every task of the project, subtasks included, in their order; there are no filters yet. A task carries the progress of its subtasks.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The tasks of the project.',
      type: TasksResponseDto,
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

export function TasksOpenDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Open a task by its number',
      description: 'For everyone who can open the project, an archived one too.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The task.',
      type: TaskResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, or the number is not a positive integer.',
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

export function TasksCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Create a task',
      description:
        'For an owner, an admin or a member. The task gets the next number of the project (never reused) and the first status of the category `backlog` or `unstarted`, and goes last. A `parentId` makes it a subtask.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new task.',
      type: TaskResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A field is missing or not valid: the title, the estimate (a multiple of 15 minutes up to 2400), the date, the priority or an id; `details` maps the field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a guest of the workspace.',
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
    ApiUnprocessableEntityResponse({
      description: PARENT_OR_ASSIGNEE_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
