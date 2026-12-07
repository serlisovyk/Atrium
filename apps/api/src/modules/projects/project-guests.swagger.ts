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
  ProjectGuestResponseDto,
  ProjectGuestsResponseDto,
} from './project-guests.dto'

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

const USER_ID_PARAM = {
  name: 'userId',
  description: 'The id of the guest.',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const FORBIDDEN_DESCRIPTION =
  'The caller is a member or a guest of the workspace: only an owner or an admin manages the guests of a project.'

const PROJECT_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key.'

export function ProjectGuestsTagDocs() {
  return ApiTags('Projects')
}

export function ProjectGuestsListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'List the guests of a project',
      description:
        'For an owner or an admin. The guests added to the project, the first added first. Works for an archived project too.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The guests of the project.',
      type: ProjectGuestsResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The key is not 2 to 5 Latin capital letters.',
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
  )
}

export function ProjectGuestsAddDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Add a guest to a project',
      description:
        'For an owner or an admin. Only a member of the workspace with the role `guest` can be added; the guest then sees the project and everything in it. Works for an archived project too. Written to the workspace audit log as `project_guest_added`.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The guest now in the project.',
      type: ProjectGuestResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is malformed, or `userId` is missing or not a uuid; `details` maps the field to its code.',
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
      description: `${PROJECT_NOT_FOUND_DESCRIPTION} Also: the user is not a member of this workspace.`,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: 'The guest is already in the project.',
      type: ErrorResponseDto,
    }),
    ApiUnprocessableEntityResponse({
      description:
        'The user is a member of the workspace but not a guest: code `NOT_A_GUEST`.',
      type: ErrorResponseDto,
    }),
  )
}

export function ProjectGuestsRemoveDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(USER_ID_PARAM),
    ApiOperation({
      summary: 'Remove a guest from a project',
      description:
        'For an owner or an admin. The guest stays in the workspace and loses the project. Works for an archived project too. Written to the workspace audit log as `project_guest_removed`.',
    }),
    ApiNoContentResponse({ description: 'The guest is removed from the project.' }),
    ApiBadRequestResponse({
      description: 'The key is malformed or the user id is not a uuid.',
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
      description: `${PROJECT_NOT_FOUND_DESCRIPTION} Also: the user is not a guest of this project.`,
      type: ErrorResponseDto,
    }),
  )
}
