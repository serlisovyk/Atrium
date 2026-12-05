import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { RegisterResponseDto } from './auth.dto'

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
      description: 'The account was created.',
      type: RegisterResponseDto,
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
