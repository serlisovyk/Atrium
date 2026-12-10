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
import { LabelResponseDto, LabelsResponseDto } from './labels.dto'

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
  description: 'The id of the label.',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const FORBIDDEN_DESCRIPTION = 'The caller is a guest of the workspace.'

const PROJECT_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key that the caller may see: the same answer for all.'

const LABEL_NOT_FOUND_DESCRIPTION = `${PROJECT_NOT_FOUND_DESCRIPTION} Or the project has no label with this id.`

const ARCHIVED_DESCRIPTION = 'The project is archived: `PROJECT_ARCHIVED`.'

const NAME_TAKEN_DESCRIPTION =
  'Another label of the project has this name, in any case; `details` is `{ "name": "NAME_TAKEN" }`.'

export function LabelsTagDocs() {
  return ApiTags('Labels')
}

export function LabelsListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'List the labels of a project',
      description:
        'For everyone who can open the project, an archived one too. Ordered by name without regard to case.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The labels of the project.',
      type: LabelsResponseDto,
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

export function LabelsCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Add a label to a project',
      description:
        'For an owner, an admin or a member. The name is trimmed, 1 to 30 characters, unique in the project without regard to case; `color` is a palette key of the statuses and defaults to `gray`. There is no limit on the number of labels.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new label.',
      type: LabelResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The name is missing, blank or over 30 characters, or the colour is not a palette key; `details` maps the field to its code.',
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
      description: `${ARCHIVED_DESCRIPTION} Or ${NAME_TAKEN_DESCRIPTION}`,
      type: ErrorResponseDto,
    }),
  )
}

export function LabelsUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Change the name or colour of a label',
      description:
        'For an owner, an admin or a member; at least one field. The tasks keep the label: they hold its id.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The changed label.',
      type: LabelResponseDto,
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
      description: LABEL_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${ARCHIVED_DESCRIPTION} Or ${NAME_TAKEN_DESCRIPTION}`,
      type: ErrorResponseDto,
    }),
  )
}

export function LabelsDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Delete a label',
      description:
        'For an owner, an admin or a member. The label is taken off every task that had it; no history event is written.',
    }),
    ApiNoContentResponse({ description: 'The label is deleted.' }),
    ApiBadRequestResponse({
      description: 'The id is not a uuid.',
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
      description: LABEL_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
