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
  ARCHIVED_DESCRIPTION,
  KEY_PARAM,
  SLUG_PARAM,
  TASK_NOT_FOUND_DESCRIPTION,
  TASK_NUMBER_PARAM,
  UNAUTHORIZED_DESCRIPTION,
} from '@shared/constants'
import {
  TaskAttachmentResponseDto,
  TaskAttachmentsResponseDto,
} from './task-attachments.dto'

const ATTACHMENT_ID_PARAM = {
  name: 'attachmentId',
  description: 'The id of the attachment.',
} as const

export function TaskAttachmentsTagDocs() {
  return ApiTags('Task attachments')
}

export function TaskAttachmentsListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(TASK_NUMBER_PARAM),
    ApiOperation({
      summary: 'List the attachments of a task',
      description:
        'For everyone who can open the project, an archived one too. All of them, at most 20, the oldest first. `url` opens a picture inline and downloads any other file, both under its name; `previewUrl` is a WebP copy of a picture, at most 480 px on the long side, and `null` for another file. Both work until `expiresAt`.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The attachments of the task.',
      type: TaskAttachmentsResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The key or the number is not valid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: TASK_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskAttachmentsCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(TASK_NUMBER_PARAM),
    ApiOperation({
      summary: 'Attach a file to a task',
      description:
        'For everyone who can open the project: a guest attaches in the projects they were added to. `fileId` is a confirmed upload of the caller in this workspace with the purpose `attachment`. A file is attached once.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new attachment.',
      type: TaskAttachmentResponseDto,
    }),
    ApiBadRequestResponse({
      description: '`fileId` or a path parameter is missing or malformed.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: `${TASK_NOT_FOUND_DESCRIPTION} Or the caller has no such file in the workspace.`,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${ARCHIVED_DESCRIPTION} Or the task holds 20 attachments: code \`TASK_ATTACHMENTS_LIMIT\`. Or the file is attached already: \`CONFLICT\`.`,
      type: ErrorResponseDto,
    }),
    ApiUnprocessableEntityResponse({
      description:
        'The file has another purpose (`FILE_PURPOSE_MISMATCH`) or its upload is not confirmed (`FILE_NOT_CONFIRMED`).',
      type: ErrorResponseDto,
    }),
  )
}

export function TaskAttachmentsDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(TASK_NUMBER_PARAM),
    ApiParam(ATTACHMENT_ID_PARAM),
    ApiOperation({
      summary: 'Remove an attachment',
      description:
        'For the person who added it, and for an owner, an admin or a member whoever added it. The file leaves the storage shortly after.',
    }),
    ApiNoContentResponse({ description: 'The attachment is removed.' }),
    ApiBadRequestResponse({
      description: 'A path parameter is malformed.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a guest and did not add the attachment.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: `${TASK_NOT_FOUND_DESCRIPTION} Or the task has no attachment with this id.`,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
