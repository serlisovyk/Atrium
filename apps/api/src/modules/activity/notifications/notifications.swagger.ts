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
import {
  NotificationsResponseDto,
  UnreadCountResponseDto,
} from './notifications.dto'

export function NotificationsTagDocs() {
  return ApiTags('Notifications')
}

export function NotificationsListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List my notifications',
      description:
        'The notifications of the caller, the newest first, 20 to a page. `cursor` is the `nextCursor` of the previous page, `nextCursor` is `null` on the last page; `unread=true` lists only the unread ones. The names of the actor, the workspace, the project and the task are the ones as they are now: an object is `null` when the notification has none, the account of the actor is gone, or the task is in the trash. A notification is deleted when the caller loses access to its workspace or project, so the list never holds one they cannot open.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'A page of the notifications of the caller.',
      type: NotificationsResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        '`cursor` or `unread` is not valid: `details` maps the field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
  )
}

export function NotificationsUnreadCountDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Count my unread notifications',
      description: 'The number of the unread notifications of the caller.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The number of the unread notifications.',
      type: UnreadCountResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
  )
}

export function NotificationsReadDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam({
      name: 'id',
      description: 'The id of the notification.',
    }),
    ApiOperation({
      summary: 'Mark a notification as read',
      description:
        'Sets the reading time of one notification of the caller. A notification that is already read stays as it is and the answer is the same.',
    }),
    ApiNoContentResponse({ description: 'The notification is read.' }),
    ApiBadRequestResponse({
      description: '`id` is not a uuid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'There is no such notification, or it belongs to another person: the same answer for both.',
      type: ErrorResponseDto,
    }),
  )
}

export function NotificationsReadAllDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Mark all my notifications as read',
      description:
        'Sets the reading time of every unread notification of the caller. With nothing unread the answer is the same.',
    }),
    ApiNoContentResponse({ description: 'Every notification is read.' }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
  )
}
