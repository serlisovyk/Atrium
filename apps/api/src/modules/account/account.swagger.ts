import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { RateLimitDocs } from '@common/throttler'
import { AccountResponseDto } from './account.dto'

export function AccountTagDocs() {
  return ApiTags('Account')
}

export function AccountGetDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'The account',
      description:
        'Answers the user the access token belongs to: the name, the language and the theme included. There is no id in the path, only the caller data can be read.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The public fields of the user.',
      type: AccountResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The token is missing, malformed or expired, or its user no longer exists.',
      type: ErrorResponseDto,
    }),
  )
}

export function AccountUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Change the account',
      description:
        'A partial update of the caller: any of `name`, `language` and `theme`; a missing one stays as it is. The email cannot be changed here and other fields are ignored.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The public fields of the user as stored.',
      type: AccountResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A field fails its rule (`details` maps it to a code), or none of the three fields is given (no `details`). Nothing changes.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The token is missing, malformed or expired, or its user no longer exists.',
      type: ErrorResponseDto,
    }),
  )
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
