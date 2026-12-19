import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { SLUG_PARAM, UNAUTHORIZED_DESCRIPTION } from '@shared/constants'
import { MyTasksResponseDto } from './my-tasks.dto'

export function MyTasksReadDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiOperation({
      summary: 'List the tasks assigned to the caller',
      description:
        'For every role of the workspace. The tasks whose assignee is the caller, from every active project of the workspace the caller can see (an owner, an admin and a member: all of them; a guest: the ones they were added to); the tasks of an archived project are left out, and so is a task in a `done` or `canceled` status that was closed more than 14 days ago. Subtasks are rows of their own. A row is the task, its project (`key`, `name`) and its status. One list without paging, ordered by the category of the status (`started`, `unstarted`, `backlog`, `done`, `canceled`), then the earliest deadline (none last), then the priority (`urgent` first), then the project key and the task number.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The tasks of the caller, an empty list when there are none.',
      type: MyTasksResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, or the caller is not a member of it: the same answer for both.',
      type: ErrorResponseDto,
    }),
  )
}
