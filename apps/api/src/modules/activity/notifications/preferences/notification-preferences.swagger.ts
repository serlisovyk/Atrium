import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { NotificationPreferencesResponseDto } from './notification-preferences.dto'

export function NotificationPreferencesTagDocs() {
  return ApiTags('Notification preferences')
}

export function NotificationPreferencesListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'My notification preferences',
      description:
        'Every notification type with `enabled`, in a fixed order. A type is enabled until the caller turns it off, so a user who changed nothing sees all of them enabled. Only the caller can be read: there is no user id in the path.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'Every type with its flag.',
      type: NotificationPreferencesResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
  )
}

export function NotificationPreferencesReplaceDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Replace my notification preferences',
      description:
        'The whole list at once: the types sent with `enabled: false` become the caller disabled set, every other type is enabled again, a type left out of `items` included. The same body twice gives the same result. A turned off type creates no new notification for the caller; the ones that exist stay. Every type can be turned off, `invite_accepted` too.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'Every type with its flag, as stored.',
      type: NotificationPreferencesResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A `type` is unknown or listed twice, or `enabled` is not a boolean: `details` maps the field to its code. Nothing changes.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
  )
}
