import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { ProjectMembersResponseDto } from './project-members.dto'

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

export function ProjectMembersTagDocs() {
  return ApiTags('Projects')
}

export function ProjectMembersListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'List the people who can be mentioned in a project',
      description:
        'For the autocomplete of mentions. The owner, the admins and the members of the workspace and the guests of this project, sorted by name, at most 20. `query` is a part of the name, any case, plain text. A guest of the project may call it. Works for an archived project too.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The people, by name.',
      type: ProjectMembersResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, or the query is longer than 100 characters.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not a member of it, the workspace has no project with this key, or the caller is a guest who was not added to the project: the same answer for all.',
      type: ErrorResponseDto,
    }),
  )
}
