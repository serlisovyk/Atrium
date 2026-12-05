import { applyDecorators } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ErrorResponseDto } from '@common/errors'
import { RateLimitDocs } from '@common/throttler'

export function AccountTagDocs() {
  return ApiTags('Account')
}

export function AccountChangePasswordDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Change the password',
      description:
        'Replaces the password of the caller and closes every other session of the user; the session of the access token stays. Limited to 5 requests per 15 minutes per address, whatever the answer.',
    }),
    ApiNoContentResponse({
      description: 'The password is changed and the other sessions are closed.',
    }),
    ApiBadRequestResponse({
      description:
        'A field fails its rule, or the current password is wrong: `details` is then `{ currentPassword: WRONG_PASSWORD }` and nothing changes.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The token is missing, malformed or expired, or its user no longer exists.',
      type: ErrorResponseDto,
    }),
    RateLimitDocs(),
  )
}

export function AccountLogOutAllDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Log out everywhere',
      description:
        'Deletes every session of the caller, the current one included, and clears the `atrium_refresh` cookie. Access tokens already issued live out their 15 minutes.',
    }),
    ApiNoContentResponse({
      description: 'Every session is closed and the cookie cleared.',
    }),
    ApiUnauthorizedResponse({
      description: 'The token is missing, malformed or expired.',
      type: ErrorResponseDto,
    }),
  )
}
