import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { RateLimitDocs } from '@common/throttler'
import { PasswordResetStatusResponseDto } from './password-reset.dto'

const TOKEN_PARAM = {
  name: 'token',
  description: 'The token of the reset link, as the server admin passed it on.',
} as const

const BAD_TOKEN_DESCRIPTION = 'The token is longer than 128 characters.'

const INVALID_LINK_DESCRIPTION =
  'The link is unknown, expired or already used: the same answer for all three.'

export function PasswordResetTagDocs() {
  return ApiTags('Password reset')
}

export function PasswordResetStatusDocs() {
  return applyDecorators(
    ApiParam(TOKEN_PARAM),
    ApiOperation({
      summary: 'Check a password reset link',
      description:
        'Public: the token in the path is the credential. Tells whether the link can still be used and until when; changes nothing. Limited to 10 requests per 15 minutes per address.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The link is valid; `expiresAt` is when it stops working.',
      type: PasswordResetStatusResponseDto,
    }),
    ApiBadRequestResponse({
      description: BAD_TOKEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: INVALID_LINK_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    RateLimitDocs(),
  )
}

export function PasswordResetResetDocs() {
  return applyDecorators(
    ApiParam(TOKEN_PARAM),
    ApiOperation({
      summary: 'Set a new password with a reset link',
      description:
        'Public: the token in the path is the credential. Sets the password, marks the link used and closes every session of the account in one transaction; the link works once, even for parallel requests. A banned account stays banned. Limited to 10 requests per 15 minutes per address.',
    }),
    ApiNoContentResponse({
      description: 'The password is changed and every session is closed.',
    }),
    ApiBadRequestResponse({
      description:
        'The password fails its rule (`details` maps `password` to a code), whatever the link is, or the token is longer than 128 characters. The link stays usable.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: INVALID_LINK_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    RateLimitDocs(),
  )
}
