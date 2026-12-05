import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { RATE_LIMIT_RETRY_AFTER_HEADER } from './auth.constants'
import { AuthResponseDto, MeResponseDto } from './auth.dto'

function AuthRateLimitDocs() {
  return ApiTooManyRequestsResponse({
    description:
      'The client address is over the limit of the route; `Retry-After` holds the seconds to wait.',
    headers: {
      [RATE_LIMIT_RETRY_AFTER_HEADER]: {
        description: 'Whole seconds until the client may try again.',
        schema: { type: 'integer' },
      },
    },
    type: ErrorResponseDto,
  })
}

export function AuthTagDocs() {
  return ApiTags('Auth')
}

export function AuthRegisterDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Register a user',
      description:
        'A public endpoint that creates an account from an email, a name and a password. The email is stored trimmed and in lower case.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description:
        'The account was created: an access token and the public fields of the user.',
      type: AuthResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The body is malformed or a field fails its rule; `details` maps each field to its code.',
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        'The email is taken in any letter case; `details` is `{ email: EMAIL_TAKEN }`.',
      type: ErrorResponseDto,
    }),
    AuthRateLimitDocs(),
  )
}

export function AuthLoginDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Log in',
      description:
        'A public endpoint that exchanges an email and a password for a short-lived access token.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The access token and the public fields of the user.',
      type: AuthResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'The body is malformed or a field fails its rule; `details` maps each field to its code.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The email is unknown or the password is wrong, answered the same: `INVALID_CREDENTIALS`.',
      type: ErrorResponseDto,
    }),
    AuthRateLimitDocs(),
  )
}

export function AuthRefreshDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Refresh the session',
      description:
        'A public endpoint that rotates the refresh token of the `atrium_refresh` cookie and answers a new access token and a new cookie. A rotated token replayed within 10 seconds gets another successor; after that every session of the user is closed.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description:
        'A new access token, the public fields of the user and a new cookie.',
      type: AuthResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The cookie is missing, unknown, expired or replayed; the cookie is cleared.',
      type: ErrorResponseDto,
    }),
    AuthRateLimitDocs(),
  )
}

export function AuthLogoutDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Log out',
      description:
        'A public endpoint that deletes the session of the `atrium_refresh` cookie and clears the cookie. It answers the same without a cookie or with an unknown one.',
    }),
    ApiNoContentResponse({
      description: 'The session is closed and the cookie cleared.',
    }),
  )
}

export function AuthMeDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'The current user',
      description: 'Answers the user the access token belongs to.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The public fields of the user.',
      type: MeResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The token is missing, malformed or expired, or its user no longer exists.',
      type: ErrorResponseDto,
    }),
  )
}
