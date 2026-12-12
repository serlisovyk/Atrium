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
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import {
  StartTimerResponseDto,
  StopTimerResponseDto,
  TimerResponseDto,
} from './task-timer.dto'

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

export function TaskTimerTagDocs() {
  return ApiTags('Timer')
}

export function TaskTimerCurrentDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Read the timer of the caller',
      description:
        'A person has at most one timer, across every workspace. `timer` is `null` when nothing runs. `task` carries what a client needs to show and open the task from any workspace.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The running timer or `null`.',
      type: TimerResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTimerStartDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(NUMBER_PARAM),
    ApiOperation({
      summary: 'Start a timer on a task',
      description:
        'For an owner, an admin and a member on any task of the project, for a guest on a task they are the assignee of. `date` is the day of the client (`YYYY-MM-DD`): the entry that the timer makes is logged on it. A timer that runs on another task is stopped and saved first: `entry` is that entry, `null` when there was none to save. Starting on the task that already has the timer changes nothing.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The running timer and the entry of the timer it replaced.',
      type: StartTimerResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        '`date` is missing or is not a calendar day, or a path parameter is malformed (`details` maps the field to its code).',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'A guest who is not the assignee of the task.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not a member of it, the workspace has no project with this key that the caller may see, or the project has no task with this number: the same answer for all.',
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        'The project is archived (`PROJECT_ARCHIVED`), or two starts at once still conflicted after the retry (`CONFLICT`).',
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTimerStopDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Stop the timer of the caller',
      description:
        'Logs the whole minutes since the start as a time entry of the caller, on the task and the day of the timer; there is no upper limit. A timer under a minute is removed and `entry` is `null`.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The new time entry, or `null`.',
      type: StopTimerResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: 'No timer is running (another tab may have stopped it).',
      type: ErrorResponseDto,
    }),
  )
}
