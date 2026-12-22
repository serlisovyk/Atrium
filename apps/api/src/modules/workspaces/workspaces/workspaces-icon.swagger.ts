import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import {
  SLUG_PARAM,
  UNAUTHORIZED_DESCRIPTION,
  WORKSPACE_NOT_FOUND_DESCRIPTION,
} from '@shared/constants'
import { WorkspaceResponseDto } from './workspaces.dto'

function WorkspacesIconAccessDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a member or a guest of the workspace.',
      type: ErrorResponseDto,
    }),
  )
}

export function WorkspacesSetIconDocs() {
  return applyDecorators(
    WorkspacesIconAccessDocs(),
    ApiOperation({
      summary: 'Set the icon of a workspace',
      description:
        'For an owner or an admin. The file is an upload of the caller to this workspace, of the purpose `workspace_icon`, already confirmed. The replaced file is removed. The change is written to the workspace audit log as `workspace_renamed` with `icon` in its details.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The workspace with the link of its icon.',
      type: WorkspaceResponseDto,
    }),
    ApiBadRequestResponse({
      description: '`fileId` is missing or not a UUID.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'No such workspace for the caller, or no such file among their uploads to it.',
      type: ErrorResponseDto,
    }),
    ApiUnprocessableEntityResponse({
      description:
        'The file has another purpose (`FILE_PURPOSE_MISMATCH`) or is not confirmed (`FILE_NOT_CONFIRMED`).',
      type: ErrorResponseDto,
    }),
  )
}

export function WorkspacesRemoveIconDocs() {
  return applyDecorators(
    WorkspacesIconAccessDocs(),
    ApiOperation({
      summary: 'Remove the icon of a workspace',
      description:
        'For an owner or an admin. The file of the icon is removed. A workspace without an icon answers 204 as well.',
    }),
    ApiNoContentResponse({ description: 'The workspace has no icon.' }),
    ApiNotFoundResponse({
      description: WORKSPACE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
