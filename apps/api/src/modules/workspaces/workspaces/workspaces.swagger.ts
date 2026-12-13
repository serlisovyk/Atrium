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
import { AuditEventsResponseDto } from '@modules/audit'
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
        'Answers only the workspaces the caller is a member of, each with the role of the caller, the oldest membership first, and the slug of the last opened one (`null` if none). An empty list is not an error.',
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

const SLUG_PARAM = {
  name: 'slug',
  description: 'The slug of the workspace.',
  example: 'my-team',
} as const

const NOT_FOUND_DESCRIPTION =
  'There is no such workspace or the caller is not a member of it: the same answer for both.'

export function WorkspacesGetDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Open a workspace',
      description:
        'Answers the workspace with the role of the caller and remembers it as the last opened one of the caller.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The workspace with the role of the caller.',
      type: WorkspaceResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function WorkspacesDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Delete a workspace',
      description:
        'Only the owner, who confirms with the name of the workspace, spelled as stored. The workspace and its memberships are gone for good; the accounts stay. Every former member gets `404` on it afterwards.',
    }),
    ApiNoContentResponse({ description: 'The workspace is deleted.' }),
    ApiBadRequestResponse({
      description:
        'The name is missing or does not match the workspace; `details` maps `name` to its code. Nothing is deleted.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a member, but not the owner.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function WorkspacesTransferDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Transfer a workspace to another member',
      description:
        'Only the owner. The member named in the body becomes the owner and the caller becomes an admin, in one transaction: a workspace always has exactly one owner.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The workspace with the new role of the caller: `admin`.',
      type: WorkspaceResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The user id is missing, not a uuid or the id of the caller; `details` maps `userId` to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a member, but not the owner.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not a member of it, or the user is not a member of this workspace.',
      type: ErrorResponseDto,
    }),
  )
}

export function WorkspacesUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Rename a workspace or change its slug',
      description:
        'Only an owner or an admin. Every field is optional, at least one is required. The old slug is free after a change.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The workspace with the new values and the role of the caller.',
      type: WorkspaceResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The body is empty or malformed or a field fails its rule; `details` maps each field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a member, but not an owner or an admin.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        'The slug belongs to another workspace; `details` is `{ slug: SLUG_TAKEN }`.',
      type: ErrorResponseDto,
    }),
  )
}

export function WorkspacesAuditDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'List the audit log of a workspace',
      description:
        'Only an owner or an admin. The events of this workspace (created, renamed, slug changed, ownership transferred, invites made, revoked and used, roles changed, members removed or left), newest first, paged by `page` and `pageSize`. Filters, all optional and combined: `q` (a part of the name or the email of the actor or the target, or of the details, in any letter case), `type` (event types separated by a comma), `actorId`, `from` and `to` (days `YYYY-MM-DD` in UTC, both included; `from` after `to` is a 400). `total` counts the found events. An event names its actor and its target and holds its details; it never holds a password, a token or a link. The events of a deleted workspace are kept and not listed.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description:
        'A page of events with the account of each actor and target (null if it no longer exists or the event has none) and the total.',
      type: AuditEventsResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A query parameter fails its rule; `details` maps it to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not a member of it, or the caller is a member who is not an owner or an admin: the same answer for all three.',
      type: ErrorResponseDto,
    }),
  )
}
