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
import { KEY_PARAM, SLUG_PARAM } from '@shared/constants'
import { ProjectMembersResponseDto } from './project-members.dto'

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
        'For the autocomplete of mentions. The owner, the admins and the members of the workspace and the guests of this project, sorted by name, in pages of `pageSize` (1 to 50, 20 by default). `nextCursor` is the `userId` to send as `cursor` for the next page, `null` on the last one; a `cursor` that names nobody of the project gives an empty page. `query` is a part of the name, any case, plain text. A guest of the project may call it. Works for an archived project too.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The people, by name.',
      type: ProjectMembersResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, the query is longer than 100 characters, the cursor is not a uuid, or `pageSize` is not 1 to 50.',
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
