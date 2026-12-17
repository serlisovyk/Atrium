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
import {
  BoardResponseDto,
  MyTasksResponseDto,
  TaskDetailResponseDto,
  TaskResponseDto,
  TasksResponseDto,
} from './tasks.dto'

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
  'The parent is not a task of this project, is a subtask itself or would make a task with subtasks a subtask: `INVALID_PARENT`. Or the assignee cannot see the project: `INVALID_ASSIGNEE`. Or the points are for a subtask: `NOT_FOR_SUBTASK`.'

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
        'For everyone who can open the project, an archived one too. The tasks of the project, subtasks included as rows of their own, with the progress of their subtasks, and on each `isSaved` (true when the caller saved it), `isWatching` (true when the caller watches it) and `watcherCount` (how many people watch it, the ones who stopped not counted). Every query parameter is optional; the values of one filter are a comma-separated list, any of them matches, different filters all have to. Without `sort` the order is that of the board; ties in any sort go by task number. Without `page` the answer is every matching task, with `page` one page; `total` is always the number of matching tasks. `overdue` (not closed, due before `today`) and `thisWeek` (Monday to Sunday around `today`) need `today`, the date in the browser. `search` finds a title that contains the text, or a task number (`12`, `WEB-12`).',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description:
        'The matching tasks, one page of them when `page` is given, and the number of all matching tasks.',
      type: TasksResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, or a query parameter is malformed: `today` is missing for `overdue` or `thisWeek`.',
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

export function BoardReadDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Read the board of a project',
      description:
        'For everyone who can open the project, an archived one too. The statuses in board order and the tasks in rank order, subtasks included (a column is the tasks with its `statusId`). A task in a `done` or `canceled` status that was closed more than 14 days ago is left out; the list of tasks still has it. `sprint` filters like the list (ids, `none`, `active`, `all`); without it a project with sprints switched on and an active sprint shows only that sprint.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The statuses and the tasks of the board.',
      type: BoardResponseDto,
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

export function MyTasksReadDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'List the tasks assigned to the caller',
      description:
        'For every role of the workspace. The tasks whose assignee is the caller, from every active project of the workspace the caller can see (an owner, an admin and a member: all of them; a guest: the ones they were added to); the tasks of an archived project are left out, and so is a task in a `done` or `canceled` status that was closed more than 14 days ago. Subtasks are rows of their own. A row is the task, its project (`key`, `name`) and its status. One list without paging, ordered by the category of the status (`started`, `unstarted`, `backlog`, `done`, `canceled`), then the earliest deadline (none last), then the priority (`urgent` first), then the project key and the task number.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The tasks of the caller, an empty list when there are none.',
      type: MyTasksResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, or the caller is not a member of it: the same answer for both.',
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
      description:
        'For everyone who can open the project, an archived one too. `isSaved` is true when the caller saved the task, `isWatching` when they watch it, and `watcherCount` is how many people watch it.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The task and its links, grouped.',
      type: TaskDetailResponseDto,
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
        'For an owner, an admin or a member. The task gets the next number of the project (never reused) and goes last. Its status is the optional `statusId` (a status of this project; a `done` or `canceled` one sets `closedAt`), or else the first status of the category `backlog` or `unstarted`. A `parentId` makes it a subtask.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new task.',
      type: TaskResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A field is missing or not valid: the title, the estimate (a multiple of 15 minutes up to 2400), the date, the priority or an id; `statusId` is not a status of this project (`INVALID`); `details` maps the field to its code.',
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

export function TasksUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Change a task',
      description:
        'At least one field. An owner, an admin and a member change any field; `assigneeId`, `dueDate`, `estimateMinutes` and `parentId` take `null` to clear. Going into a `done` or `canceled` status sets `closedAt`, going back to an open one clears it. A guest may send only `statusId`, and only for a task assigned to them.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The changed task.',
      type: TaskResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'No field is sent, or a field is not valid; `statusId` is not a status of this project (`details` is `{ "statusId": "INVALID" }`).',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description:
        'The caller is a guest who sends a field other than `statusId`, or whose task is not assigned to them.',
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
    ApiUnprocessableEntityResponse({
      description: PARENT_OR_ASSIGNEE_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TasksMoveDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Move a task to a column and a place',
      description:
        'For an owner, an admin or a member; a guest only for a task assigned to them. `statusId` is the column; `beforeId` is the task that stays above the card and `afterId` the one that stays below it (both optional; neither puts the card last). The server computes the rank and puts the card right after `beforeId`, or right before `afterId`, so cards put into one place get different ranks. A change of status sets or clears `closedAt` and writes a `status_changed` event to the history; a move inside the column writes none.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The moved task.',
      type: TaskResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A field is not valid or `statusId` is missing; `statusId` is not a status of this project (`details` is `{ "statusId": "INVALID" }`).',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a guest and the task is not assigned to them.',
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
    ApiUnprocessableEntityResponse({
      description:
        'A neighbour is not a task of this project in the target status, is the card itself, or the one above does not stand above the one below: `INVALID_NEIGHBOUR`.',
      type: ErrorResponseDto,
    }),
  )
}

export function TasksDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Delete a task',
      description:
        'For an owner or an admin, and for a member only a task they created. The task goes to the trash of the project with its subtasks, where it can be restored; a running timer on it is stopped and its time is saved. Its number is never used again.',
    }),
    ApiNoContentResponse({ description: 'The task is in the trash.' }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, or the number is not a positive integer.',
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
      description: TASK_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
