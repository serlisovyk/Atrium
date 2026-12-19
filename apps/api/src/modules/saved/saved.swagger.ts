import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { UNAUTHORIZED_DESCRIPTION } from '@shared/constants'
import { SavedResponseDto } from './saved.dto'

export function SavedTagDocs() {
  return ApiTags('Saved')
}

export function SavedListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List my saved tasks and projects',
      description:
        'The list of the caller, the newest first, in pages of `pageSize` (1 to 100, 50 by default) from `page` (1 by default); `total` counts every item of the caller, a page past the end is empty. `kind` narrows it to `task` or `project`. A task item carries the number, the key, the title and the project of the task; a project item the key and the name; both the workspace. The names are read when the list is read. A saved item is deleted when the caller loses access to its workspace or project, and a task in the trash is not listed until it is restored.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The saved items of the caller.',
      type: SavedResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        '`kind` is not `task` or `project`, or `page` or `pageSize` is not an integer in its range: `details` maps it to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function SavedSaveTaskDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({ name: 'taskId', description: 'The id of the task.' }),
    ApiOperation({
      summary: 'Save a task',
      description:
        'Adds the task to the saved items of the caller. Saving a task that is already saved changes nothing and the answer is the same.',
    }),
    ApiNoContentResponse({ description: 'The task is saved.' }),
    ApiBadRequestResponse({
      description: '`taskId` is not a uuid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such task, it is in the trash, or the caller cannot open its project: the same answer for all three.',
      type: ErrorResponseDto,
    }),
  )
}

export function SavedRemoveTaskDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({ name: 'taskId', description: 'The id of the task.' }),
    ApiOperation({
      summary: 'Remove a task from the saved items',
      description:
        'Deletes the own saved item of the task. A task that is not saved gives the same answer.',
    }),
    ApiNoContentResponse({ description: 'The task is not saved any more.' }),
    ApiBadRequestResponse({
      description: '`taskId` is not a uuid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function SavedSaveProjectDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({ name: 'projectId', description: 'The id of the project.' }),
    ApiOperation({
      summary: 'Save a project',
      description:
        'Adds the project to the saved items of the caller. Saving a project that is already saved changes nothing and the answer is the same.',
    }),
    ApiNoContentResponse({ description: 'The project is saved.' }),
    ApiBadRequestResponse({
      description: '`projectId` is not a uuid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such project, or the caller cannot open it: the same answer for both.',
      type: ErrorResponseDto,
    }),
  )
}

export function SavedRemoveProjectDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({ name: 'projectId', description: 'The id of the project.' }),
    ApiOperation({
      summary: 'Remove a project from the saved items',
      description:
        'Deletes the own saved item of the project. A project that is not saved gives the same answer.',
    }),
    ApiNoContentResponse({ description: 'The project is not saved any more.' }),
    ApiBadRequestResponse({
      description: '`projectId` is not a uuid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}
