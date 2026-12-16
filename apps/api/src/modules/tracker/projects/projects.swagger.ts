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
import { ProjectResponseDto, ProjectsResponseDto } from './projects.dto'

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

const PROJECT_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key that the caller may see.'

const KEY_BAD_REQUEST_DESCRIPTION = 'The key is not 2 to 5 Latin capital letters.'

const ARCHIVED_CONFLICT_DESCRIPTION =
  'The project is archived: the error code is `PROJECT_ARCHIVED`. Restore it first.'

const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

const WORKSPACE_NOT_FOUND_DESCRIPTION =
  'There is no such workspace or the caller is not a member of it: the same answer for both.'

export function ProjectsTagDocs() {
  return ApiTags('Projects')
}

export function ProjectsListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'List the projects of a workspace',
      description:
        'For every role of the workspace. Active and archived projects together, oldest first, each with `taskCount`: the number of its tasks that are not in the trash, and `isSaved`: true when the caller saved it. An owner, an admin and a member see every project; a guest sees only the projects they were added to, and gets an empty list when there are none.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The projects the caller may see.',
      type: ProjectsResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: WORKSPACE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function ProjectsOpenDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Open a project by its key',
      description:
        'For every role of the workspace. A project the caller may not see answers like a missing one. `isSaved` is true when the caller saved the project.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The project.',
      type: ProjectResponseDto,
    }),
    ApiBadRequestResponse({
      description: KEY_BAD_REQUEST_DESCRIPTION,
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

export function ProjectsCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Create a project',
      description:
        'For an owner or an admin. The `key` is 2 to 5 Latin capital letters, unique in the workspace and never changed after creation; `description` is optional. Without `copyStatusesFrom` the project gets the default statuses in the language of the caller (`uk` or `en`). The creation is written to the workspace audit log as `project_created`.',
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

export function ProjectsUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary:
        'Rename a project, change its description or switch sprints on or off',
      description:
        'For an owner or an admin. Send `name`, `description`, `sprintsEnabled` or any of them; the key never changes. Switching sprints off keeps the sprints and the sprint of every task. An archived project is read-only: restore it first. A changed name is written to the workspace audit log as `project_renamed`.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The project after the change.',
      type: ProjectResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is malformed, the body has neither a name nor a description, or a value is blank or too long; `details` maps the field to its code.',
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
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_CONFLICT_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function ProjectsArchiveDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Archive a project',
      description:
        'For an owner or an admin, with no body. An archived project stays in the list with `archivedAt` set and becomes read-only: a write into it answers `409` `PROJECT_ARCHIVED`. Archiving an archived project answers `200` and changes nothing. Written to the workspace audit log as `project_archived`.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The project with its archive date.',
      type: ProjectResponseDto,
    }),
    ApiBadRequestResponse({
      description: KEY_BAD_REQUEST_DESCRIPTION,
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
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function ProjectsRestoreDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Restore an archived project',
      description:
        'For an owner or an admin, with no body. The project is writable again and `archivedAt` is `null`. Restoring an active project answers `200` and changes nothing. Written to the workspace audit log as `project_restored`.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The active project.',
      type: ProjectResponseDto,
    }),
    ApiBadRequestResponse({
      description: KEY_BAD_REQUEST_DESCRIPTION,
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
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function ProjectsDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Delete a project',
      description:
        'Only the owner, who confirms with the key of the project in the body. An active or an archived project goes with everything in it, and its key is free again. Written to the workspace audit log as `project_deleted`; the events of the project stay.',
    }),
    ApiNoContentResponse({ description: 'The project is deleted.' }),
    ApiBadRequestResponse({
      description:
        'The key in the path or in the body is malformed, or the body key is not the key of the project; `details` maps `key` to its code. Nothing is deleted.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is an admin, a member or a guest, not the owner.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
