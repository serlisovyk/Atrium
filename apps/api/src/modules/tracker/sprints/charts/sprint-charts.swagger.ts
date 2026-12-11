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
import { BurndownResponseDto, VelocityResponseDto } from './sprint-charts.dto'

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

export function SprintChartsTagDocs() {
  return ApiTags('Sprints')
}

export function SprintChartsVelocityDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Velocity of a project',
      description:
        'For everyone who can open the project, an archived one too. The last 10 completed sprints by number, each with the points fixed when it started and when it completed.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The completed sprints, oldest first; empty without any.',
      type: VelocityResponseDto,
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

export function SprintChartsBurndownDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Burndown of a sprint',
      description:
        'For everyone who can open the project, an archived one too. One entry per day from the start date: the points in the sprint (`scope`), the points not done yet (`remaining`) and the straight line to zero (`ideal`), rebuilt from the task history. Days after today, or after the completion day, have `null` for `scope` and `remaining`. `timeZone` (IANA, `UTC` by default) decides which day an event falls on.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The burndown of the sprint.',
      type: BurndownResponseDto,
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
