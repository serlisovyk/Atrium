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
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { FILE_LINKS_MAX } from '@atrium/shared'
import { ErrorResponseDto } from '@common/errors'
import { RateLimitDocs } from '@common/throttler'
import {
  FORBIDDEN_DESCRIPTION,
  SLUG_PARAM,
  UNAUTHORIZED_DESCRIPTION,
  WORKSPACE_NOT_FOUND_DESCRIPTION,
} from '@shared/constants'
import {
  CreateFileUploadResponseDto,
  FileLinksResponseDto,
  FileResponseDto,
} from './files.dto'

const UPLOAD_DESCRIPTION =
  'Makes a `pending` file and answers the form of a presigned POST: send `multipart/form-data` to `upload.url` with every field of `upload.fields`, then the file as `file`, within five minutes. The storage takes only that key and type, not an empty body and at most `size` bytes. Then confirm the file.'

const CONFIRM_DESCRIPTION =
  'Checks the uploaded object (its size and the content of its declared type), moves it to its permanent key and answers the file `ready`. An image comes out as WebP without metadata. A confirmation of a `ready` file answers it again. A file that fails a check is removed; one not confirmed within a day is gone too.'

const LINKS_DESCRIPTION = `Signs a \`GET\` URL for each id that is a \`ready\` file of the workspace, at most ${FILE_LINKS_MAX} ids. A guest gets links only for pictures of texts (\`text_image\`): those they uploaded, and those a text of a project of theirs holds (its description, its tasks outside the trash with their comments, its task templates). Any other id is absent from the answer, whether it exists or not. A URL is the same within an hour, so a browser can cache an image, and works for one to two hours: ask again before \`expiresAt\`. An image opens inline, any other file downloads under its name.`

const ID_PARAM = { name: 'id', description: 'The id of the file.' }

function uploadResponses() {
  return applyDecorators(
    ApiBearerAuth(),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The pending file and the form of the storage.',
      type: CreateFileUploadResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The purpose, the name, the size or the type is not accepted: `details` maps each wrong field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    RateLimitDocs(),
  )
}

function confirmResponses() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(ID_PARAM),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The ready file.',
      type: FileResponseDto,
    }),
    ApiBadRequestResponse({
      description: '`id` is not a uuid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        '`FILE_CONFIRMATION_RUNNING`: another confirmation of this file is at work.',
      type: ErrorResponseDto,
    }),
    ApiUnprocessableEntityResponse({
      description:
        '`FILE_NOT_UPLOADED`: there is no object yet, upload and confirm again. `FILE_SIZE_MISMATCH`, `FILE_TYPE_MISMATCH`, `FILE_IMAGE_INVALID`: the file is rejected and removed.',
      type: ErrorResponseDto,
    }),
  )
}

export function FilesTagDocs() {
  return ApiTags('Files')
}

export function FilesCreateDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Start the upload of an avatar',
      description: UPLOAD_DESCRIPTION,
    }),
    uploadResponses(),
  )
}

export function FilesConfirmDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Confirm an upload of the account',
      description: CONFIRM_DESCRIPTION,
    }),
    confirmResponses(),
    ApiNotFoundResponse({
      description: 'There is no such file of the caller.',
      type: ErrorResponseDto,
    }),
  )
}

export function FilesCreateInWorkspaceDocs() {
  return applyDecorators(
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Start the upload of a file of a workspace',
      description: `An attachment and a picture of a text are for every member, a guest included; an icon of the workspace or of a project for the owner and admins. ${UPLOAD_DESCRIPTION}`,
    }),
    uploadResponses(),
    ApiForbiddenResponse({
      description: FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: WORKSPACE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function FilesConfirmInWorkspaceDocs() {
  return applyDecorators(
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'Confirm an upload of a workspace',
      description: CONFIRM_DESCRIPTION,
    }),
    confirmResponses(),
    ApiForbiddenResponse({
      description: FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace for the caller, or no such file of the caller in it.',
      type: ErrorResponseDto,
    }),
  )
}

export function FilesLinksInWorkspaceDocs() {
  return applyDecorators(
    ApiParam(SLUG_PARAM),
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Get links for reading files of a workspace',
      description: LINKS_DESCRIPTION,
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The links of the files the caller may read.',
      type: FileLinksResponseDto,
    }),
    ApiBadRequestResponse({
      description: '`ids` is missing, empty, too long or holds a non-uuid.',
      type: ErrorResponseDto,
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
