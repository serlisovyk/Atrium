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
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import {
  KEY_PARAM,
  PROJECT_NOT_FOUND_DESCRIPTION,
  SLUG_PARAM,
  UNAUTHORIZED_DESCRIPTION,
} from '@shared/constants'
import { ProjectResponseDto } from '../projects.dto'

function ProjectIconAccessDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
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

export function ProjectIconSetDocs() {
  return applyDecorators(
    ProjectIconAccessDocs(),
    ApiOperation({
      summary: 'Set the icon of a project',
      description:
        'For an owner or an admin. The file is an upload of the caller to this workspace, of the purpose `project_icon`, already confirmed. The replaced file is removed. The change is written to the workspace audit log as `project_renamed` with `icon` in its details.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The project with the link of its icon.',
      type: ProjectResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The key is malformed, or `fileId` is missing or not a UUID.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'No such project for the caller, or no such file among their uploads to the workspace.',
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        'The project is archived (`PROJECT_ARCHIVED`), or the file is the icon of another project.',
      type: ErrorResponseDto,
    }),
    ApiUnprocessableEntityResponse({
      description:
        'The file has another purpose (`FILE_PURPOSE_MISMATCH`) or is not confirmed (`FILE_NOT_CONFIRMED`).',
      type: ErrorResponseDto,
    }),
  )
}

export function ProjectIconRemoveDocs() {
  return applyDecorators(
    ProjectIconAccessDocs(),
    ApiOperation({
      summary: 'Remove the icon of a project',
      description:
        'For an owner or an admin. The file of the icon is removed. A project without an icon answers 204 as well.',
    }),
    ApiNoContentResponse({ description: 'The project has no icon.' }),
    ApiBadRequestResponse({
      description: 'The key is not 2 to 5 Latin capital letters.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: 'The project is archived (`PROJECT_ARCHIVED`).',
      type: ErrorResponseDto,
    }),
  )
}
