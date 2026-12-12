import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { TimeReportResponseDto } from './time-report.dto'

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

const ID_PARAM = {
  name: 'id',
  description: 'The id of the sprint.',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const PROJECT_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key that the caller may see: the same answer for all.'

const REPORT_DESCRIPTION =
  'For everyone who can open the project, an archived one too. One row per top-level task with its estimate, the time spent (its subtasks included) and the difference, and the time per person. `owner` and `admin` see every person; everyone else sees only their own row, and the team total in `spentMinutes`. Only saved time entries count, never a running timer.'

export function TimeReportTagDocs() {
  return ApiTags('Time entries')
}

export function SprintTimeReportDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Time report of a sprint',
      description: `${REPORT_DESCRIPTION} An entry counts when its day is within the dates of the sprint and its task was in the sprint on that day, by the task history. A sprint without an end date ends with the day of its completion, or today while it is active. \`tz\` (IANA, \`UTC\` by default) decides which day a move between sprints falls on.`,
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The report of the sprint.',
      type: TimeReportResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, the id is not a uuid or the time zone is unknown.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: `${PROJECT_NOT_FOUND_DESCRIPTION} Or the project has no sprint with this id.`,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: 'The sprint is still planned: `SPRINT_STATE`.',
      type: ErrorResponseDto,
    }),
  )
}

export function PeriodTimeReportDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Time report of a project for a period',
      description: `${REPORT_DESCRIPTION} An entry counts when its day is from \`from\` to \`to\`, both included; the period is at most 366 days. The days are calendar days, so there is no time zone: \`period.timeZone\` is \`null\`.`,
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The report of the period.',
      type: TimeReportResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, `from` or `to` is missing or not a date, `to` is before `from`, or the period is longer than 366 days.',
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
