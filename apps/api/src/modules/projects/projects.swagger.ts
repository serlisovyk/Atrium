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
import { ProjectResponseDto } from './projects.dto'

const SLUG_PARAM = {
  name: 'slug',
  description: 'The slug of the workspace.',
  example: 'my-team',
} as const

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const WORKSPACE_NOT_FOUND_DESCRIPTION =
  'There is no such workspace or the caller is not a member of it: the same answer for both.'

export function ProjectsTagDocs() {
  return ApiTags('Projects')
}

export function ProjectsCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Create a project',
      description:
        'For an owner or an admin. The `key` is 2 to 5 Latin capital letters, unique in the workspace and never changed after creation; `description` is optional. The creation is written to the workspace audit log as `project_created`.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new project.',
      type: ProjectResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The name is missing, blank or too long, the key is not 2 to 5 capital letters, or the description is too long; `details` maps the field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a member or a guest of the workspace.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: WORKSPACE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        'The key is already used by a project of this workspace; `details` is `{ "key": "KEY_TAKEN" }`.',
      type: ErrorResponseDto,
    }),
  )
}
