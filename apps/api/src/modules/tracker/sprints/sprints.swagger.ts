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
import { SprintResponseDto, SprintsResponseDto } from './sprints.dto'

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

const FORBIDDEN_DESCRIPTION = 'The caller is a guest of the workspace.'

const PROJECT_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key that the caller may see: the same answer for all.'

const SPRINT_NOT_FOUND_DESCRIPTION = `${PROJECT_NOT_FOUND_DESCRIPTION} Or the project has no sprint with this id.`

const WRITE_CONFLICT_DESCRIPTION =
  'The project is archived: `PROJECT_ARCHIVED`. Or sprints are switched off in the project: `SPRINTS_DISABLED`.'

const STATE_CONFLICT_DESCRIPTION = 'The sprint is not planned: `SPRINT_STATE`.'

export function SprintsTagDocs() {
  return ApiTags('Sprints')
}

export function SprintsListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'List the sprints of a project',
      description:
        'For everyone who can open the project, an archived one too, and while sprints are switched off. Ordered by number.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The sprints of the project.',
      type: SprintsResponseDto,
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

export function SprintsCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Plan a sprint',
      description:
        'For an owner, an admin or a member. The sprint is planned and gets the next number of the project; the name is `Sprint <number>` when it is not sent. The dates are optional; the end may not be before the start.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new sprint.',
      type: SprintResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The name, the goal or a date is not valid, or the end is before the start; `details` maps the field to its code.',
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
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: WRITE_CONFLICT_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function SprintsUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Change a planned sprint',
      description:
        'For an owner, an admin or a member; at least one field. A date is checked against the stored other one; `null` clears a date.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The changed sprint.',
      type: SprintResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'No field is sent, a field is not valid or the end is before the start; `details` maps the field to its code.',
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
      description: SPRINT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${WRITE_CONFLICT_DESCRIPTION} Or ${STATE_CONFLICT_DESCRIPTION}`,
      type: ErrorResponseDto,
    }),
  )
}

export function SprintsStartDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Start a planned sprint',
      description:
        'For an owner, an admin or a member. The sprint becomes active, `startPoints` is the sum of the points of its top-level tasks now, and the start date is today (UTC) when it has none. A project has one active sprint.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The started sprint.',
      type: SprintResponseDto,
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
      description: SPRINT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${WRITE_CONFLICT_DESCRIPTION} Or ${STATE_CONFLICT_DESCRIPTION} Or the project already has an active sprint: \`SPRINT_ALREADY_ACTIVE\`.`,
      type: ErrorResponseDto,
    }),
  )
}

export function SprintsCompleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Complete an active sprint',
      description:
        'For an owner, an admin or a member. `completedPoints` is the sum of the points of its done top-level tasks. The tasks that are still open, their subtasks too, move to the planned sprint `moveTo` or, without it, to the backlog, each with a history event; the done ones stay in the sprint.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The completed sprint.',
      type: SprintResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        '`moveTo` is not a planned sprint of this project; `details` maps the field to its code.',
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
      description: SPRINT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${WRITE_CONFLICT_DESCRIPTION} Or the sprint is not active: \`SPRINT_STATE\`.`,
      type: ErrorResponseDto,
    }),
  )
}

export function SprintsDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Delete a planned sprint',
      description:
        'For an owner, an admin or a member. The tasks of the sprint, subtasks included, go back to the backlog, each with a history event.',
    }),
    ApiNoContentResponse({ description: 'The sprint is deleted.' }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, or the id is not a uuid.',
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
      description: SPRINT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${WRITE_CONFLICT_DESCRIPTION} Or ${STATE_CONFLICT_DESCRIPTION}`,
      type: ErrorResponseDto,
    }),
  )
}
