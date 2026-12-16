import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { SearchResponseDto } from './search.dto'

export function SearchTagDocs() {
  return ApiTags('Search')
}

export function SearchDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({
      name: 'slug',
      description: 'The slug of the workspace.',
      example: 'my-team',
    }),
    ApiOperation({
      summary: 'Search tasks, projects and comments of a workspace',
      description:
        'For every role of the workspace; a guest finds only the projects they are added to. The text is cut into words and a word matches by its beginning in the title or the description of a task (every word is needed), a title similar to the text matches too, so does a typo; `WEB-12` finds that task first. A project is found by a part of its name or by its key. A comment is found when every word of the text starts a word of its body; its `fragment` is the piece of the body around the words, and a comment of a trashed task is never found. Trashed tasks are never found. Archived projects and their tasks come at the end of their group with `isArchived`. A task carries a `fragment`: the title, or the start of the description when only it has the words, as pieces with the found words marked (plain text, never HTML). `limit` applies to each group.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The found tasks, projects and comments.',
      type: SearchResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The text is missing or shorter than 2 or longer than 100 characters, or `limit` is not a whole number from 1 to 50.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace or the caller is not a member of it: the same answer for both.',
      type: ErrorResponseDto,
    }),
  )
}
