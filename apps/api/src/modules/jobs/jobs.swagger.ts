import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { AdminJobRunResponseDto, AdminJobsResponseDto } from './jobs.dto'

const NOT_ADMIN_DESCRIPTION =
  'The caller is not the server admin, or no admin is configured: the same answer for both. For a run it is also the answer for a name no scheduler has.'

export function JobsTagDocs() {
  return ApiTags('Admin')
}

export function AdminListJobsDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List the background jobs',
      description:
        'Only the server admin. One item per job scheduler of every queue, ordered by queue and name: the cron `pattern`, the next run, the newest completed run still kept by BullMQ (finish time, duration, the `{ summary, counts }` result or `null`) and the newest failed run still kept. A job that never ran, or whose runs were all pruned, has `lastRun` and `lastError` `null`.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The jobs with their schedule, last run and last error.',
      type: AdminJobsResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_ADMIN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function AdminRunJobDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({ name: 'name', description: 'The name of a scheduled job.' }),
    ApiOperation({
      summary: 'Run a background job now',
      description:
        'Only the server admin. Adds the job to its queue outside its schedule, with its name as the deduplication id so that one manual run at a time exists, and answers at once: the worker runs it, and the result shows in the list. Written to the audit log of the accounts.',
    }),
    ZodResponse({
      status: HttpStatus.ACCEPTED,
      description: 'The job is queued.',
      type: AdminJobRunResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The name fails its rule.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: NOT_ADMIN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        'A manual run of that job is already waiting or running. Nothing is added.',
      type: ErrorResponseDto,
    }),
  )
}
