import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ProjectResponseDto } from '@modules/tracker/projects'
import { ErrorResponseDto } from '@common/errors'

export function SampleProjectTagDocs() {
  return ApiTags('Projects')
}

export function SampleProjectCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({
      name: 'slug',
      description: 'The slug of the workspace.',
      example: 'my-team',
    }),
    ApiOperation({
      summary: 'Create a sample project',
      description:
        'For an owner or an admin. Sends no body. Creates a project with the default statuses, three labels and ten tasks in every status category, with subtasks, priorities, due dates, estimates and markdown descriptions; the texts are in the language of the caller (`uk` or `en`) and the caller is the assignee. The key is the first free of `DEMO`, `DEMOA` to `DEMOZ`, so a workspace holds 27 samples at most. The answer and the realtime event are those of the creation of a project, and the sample is deleted like any project.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new project.',
      type: ProjectResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: 'The caller is a member or a guest of the workspace.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace or the caller is not a member of it: the same answer for both.',
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: 'All 27 sample keys are taken: `SAMPLE_KEYS_EXHAUSTED`.',
      type: ErrorResponseDto,
    }),
  )
}
