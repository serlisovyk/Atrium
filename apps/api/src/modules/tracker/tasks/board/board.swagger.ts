import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import {
  KEY_PARAM,
  PROJECT_NOT_FOUND_DESCRIPTION,
  SLUG_PARAM,
  UNAUTHORIZED_DESCRIPTION,
} from '@shared/constants'
import { BoardResponseDto } from './board.dto'

export function BoardReadDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Read the board of a project',
      description:
        'For everyone who can open the project, an archived one too. The statuses in board order and the tasks in rank order, subtasks included (a column is the tasks with its `statusId`). A task in a `done` or `canceled` status that was closed more than 14 days ago is left out; the list of tasks still has it. `sprint` filters like the list (ids, `none`, `active`, `all`); without it a project with sprints switched on and an active sprint shows only that sprint.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The statuses and the tasks of the board.',
      type: BoardResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The key is not 2 to 5 Latin capital letters.',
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
