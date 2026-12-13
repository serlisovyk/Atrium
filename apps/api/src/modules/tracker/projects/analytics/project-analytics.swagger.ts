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
import {
  ProjectAnalyticsResponseDto,
  ProjectWorkloadResponseDto,
} from './project-analytics.dto'

export function ProjectAnalyticsTagDocs() {
  return ApiTags('Projects')
}

export function ProjectAnalyticsDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({
      name: 'slug',
      description: 'The slug of the workspace.',
      example: 'my-team',
    }),
    ApiParam({
      name: 'key',
      description: 'The key of the project: 2 to 5 Latin capital letters.',
      example: 'WEB',
    }),
    ApiOperation({
      summary: 'Analytics summary of a project',
      description:
        'For everyone who can open the project, an archived one too. The task counts by status category and priority, the overdue count, the tasks completed per week, the cycle time (from the first entry into a started status to the last entry into a done one; average and median in minutes), the time spent, and, with sprints switched on, the velocity and the burndown of the active sprint. The period is `weeks` weeks (1 to 26, 8 by default) ending with the current one; weeks start on Monday in the zone `tz` (IANA, `UTC` by default).',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The summary of the project.',
      type: ProjectAnalyticsResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, `weeks` is not a whole number from 1 to 26 or the time zone is unknown.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key that the caller may see: the same answer for all.',
      type: ErrorResponseDto,
    }),
  )
}

export function ProjectWorkloadDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({
      name: 'slug',
      description: 'The slug of the workspace.',
      example: 'my-team',
    }),
    ApiParam({
      name: 'key',
      description: 'The key of the project: 2 to 5 Latin capital letters.',
      example: 'WEB',
    }),
    ApiOperation({
      summary: 'Workload by person of a project',
      description:
        'For the owner and the admin of the workspace only. A row per person: the open tasks, the sum of their estimates, the overdue ones, the tasks closed in the period and the time the person logged in it; the tasks without an assignee are one more row. A person with none of these is not listed. The period is that of the summary: `weeks` weeks (1 to 26, 8 by default) ending with the current one, weeks start on Monday in the zone `tz` (IANA, `UTC` by default).',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The workload of the project.',
      type: ProjectWorkloadResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The key is not 2 to 5 Latin capital letters, `weeks` is not a whole number from 1 to 26 or the time zone is unknown.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such workspace, the caller is not its owner or admin, or the workspace has no project with this key that the caller may see: the same answer for all.',
      type: ErrorResponseDto,
    }),
  )
}
