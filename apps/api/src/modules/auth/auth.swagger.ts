import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { AuthResponseDto, MeResponseDto } from './auth.dto'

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
        'The body is malformed or a field fails its rule; `details` names each field.',
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: 'The email is taken in any letter case; `details` names `email`.',
      type: ErrorResponseDto,
    }),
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
        'The body is malformed or a field fails its rule; `details` names each field.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The email is unknown or the password is wrong, answered the same: `INVALID_CREDENTIALS`.',
      type: ErrorResponseDto,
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
