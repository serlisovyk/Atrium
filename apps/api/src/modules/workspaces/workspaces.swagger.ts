import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { WorkspaceResponseDto, WorkspacesResponseDto } from './workspaces.dto'

export function WorkspacesTagDocs() {
  return ApiTags('Workspaces')
}

export function WorkspacesCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Create a workspace',
      description:
        'Creates a workspace and makes the caller its owner. Without a `slug` it is built from the name by transliteration; a taken built slug gets `-2`, `-3`, and so on.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The workspace with the role of the caller: `owner`.',
      type: WorkspaceResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The body is malformed or a field fails its rule; `details` maps each field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        'The `slug` the client sent is taken; `details` is `{ slug: SLUG_TAKEN }`.',
      type: ErrorResponseDto,
    }),
  )
}

export function WorkspacesListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List the workspaces of the caller',
      description:
        'Answers only the workspaces the caller is a member of, each with the role of the caller, the oldest membership first. An empty list is not an error.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The workspaces of the caller.',
      type: WorkspacesResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
  )
}
