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
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { StatusesResponseDto, StatusResponseDto } from './statuses.dto'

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
  description: 'The id of the status.',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const FORBIDDEN_DESCRIPTION = 'The caller is a member or a guest of the workspace.'

const PROJECT_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key that the caller may see: the same answer for all.'

const STATUS_NOT_FOUND_DESCRIPTION = `${PROJECT_NOT_FOUND_DESCRIPTION} Or the project has no status with this id.`

const ARCHIVED_DESCRIPTION = 'The project is archived: `PROJECT_ARCHIVED`.'

export function StatusesTagDocs() {
  return ApiTags('Statuses')
}

export function StatusesListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'List the statuses of a project',
      description:
        'For everyone who can open the project, an archived one too. The statuses are the columns of the board, in their order.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The statuses of the project, in board order.',
      type: StatusesResponseDto,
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

export function StatusesCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Add a status to a project',
      description:
        'For an owner or an admin. The status is placed last; `color` defaults to `gray`.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new status.',
      type: StatusResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The name is missing, blank or over 50 characters, or the category or the colour is not one of the allowed values; `details` maps the field to its code.',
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
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function StatusesUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Change the name, colour or category of a status',
      description:
        'For an owner or an admin; at least one field. A category change that would leave the project without an open status (`backlog`, `unstarted`, `started`) or without a `done` one is refused; one that crosses between open and closed sets or clears the closing time of the status tasks.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The changed status.',
      type: StatusResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'No field is sent, or a field is not valid; `details` maps the field to its code.',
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
      description: STATUS_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${ARCHIVED_DESCRIPTION} Or the change would leave no open or no done status: \`STATUS_REQUIRED\`.`,
      type: ErrorResponseDto,
    }),
  )
}

export function StatusesMoveDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Move a status to another place on the board',
      description:
        'For an owner or an admin. `afterId` is the status this one goes after, or `null` to put it first; the server works out the position between the new neighbours.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The moved status.',
      type: StatusResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The id or `afterId` is not a uuid, or `afterId` is the status itself or not a status of this project (`details` is `{ "afterId": "INVALID" }`).',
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
      description: STATUS_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function StatusesDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiQuery({
      name: 'moveTo',
      required: false,
      description:
        'The id of the status that takes the tasks of the deleted one: another status of the project. Required when the status holds tasks.',
    }),
    ApiOperation({
      summary: 'Delete a status',
      description:
        'For an owner or an admin. The last open (`backlog`, `unstarted`, `started`) status and the last `done` status cannot be deleted. The tasks of the status move to `moveTo`, and their closing time follows its category.',
    }),
    ApiNoContentResponse({ description: 'The status is deleted.' }),
    ApiBadRequestResponse({
      description:
        'The id or `moveTo` is not a uuid, `moveTo` is the status itself or not a status of this project (`details` is `{ "moveTo": "INVALID" }`), or the status holds tasks and `moveTo` is missing (`{ "moveTo": "REQUIRED" }`).',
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
      description: STATUS_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${ARCHIVED_DESCRIPTION} Or the project would be left with no open or no done status: \`STATUS_REQUIRED\`.`,
      type: ErrorResponseDto,
    }),
  )
}
