import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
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
        'Answers the user the access token belongs to: the name, the language, the theme and the accessibility settings (text size, high contrast, underlined links, less motion) included. There is no id in the path, only the caller data can be read.',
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
        'A partial update of the caller: any of `name`, `language`, `theme`, `textSize` (`standard`, `large` or `xlarge`: 100, 112 or 125%), `highContrast`, `underlineLinks` and `reduceMotion` (booleans); a missing one stays as it is. The email cannot be changed here and other fields are ignored.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The public fields of the user as stored.',
      type: AccountResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A field fails its rule (`details` maps it to a code), or none of the fields is given (no `details`). Nothing changes.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The token is missing, malformed or expired, or its user no longer exists.',
      type: ErrorResponseDto,
    }),
  )
}

export function AccountDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Delete the account',
      description:
        'Deletes the user of the access token for good after checking the current password. Workspaces with no other member are deleted with it; the other workspaces lose the member as on leaving. Comments, history, time entries, links and attachments stay without a person, and a task the user created has `creatorId: null`. Takes a login session only, not a personal access token. Limited to 5 requests per 15 minutes per address, whatever the answer.',
    }),
    ApiNoContentResponse({
      description:
        'The account is deleted, every session is closed and the `atrium_refresh` cookie cleared.',
    }),
    ApiBadRequestResponse({
      description:
        'The password is missing or fails its rule, or it is wrong: `details` is then `{ currentPassword: WRONG_PASSWORD }` and nothing changes.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The token is missing, malformed or expired, or its user no longer exists.',
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description:
        '`CANNOT_DELETE_SERVER_ADMIN`: the email is listed in `ADMIN_EMAILS`. `OWNS_WORKSPACES`: the user owns workspaces with other members; `details.workspaces` lists their `slug` and `name`, transfer or delete them first. Nothing changes.',
      type: ErrorResponseDto,
    }),
    RateLimitDocs(),
  )
}

export function AccountSetAvatarDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Set the avatar',
      description:
        'Takes the id of a confirmed file with the purpose `avatar` that the caller uploaded through `POST /account/files`. The file of the previous avatar is removed afterwards; setting the current one again changes nothing.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The public fields of the user, with the link of the avatar.',
      type: AccountResponseDto,
    }),
    ApiBadRequestResponse({
      description: '`fileId` is missing or not an id.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description:
        'The token is missing, malformed or expired, or its user no longer exists.',
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description:
        'No such file uploaded by the caller, or it was replaced or removed before.',
      type: ErrorResponseDto,
    }),
    ApiUnprocessableEntityResponse({
      description:
        '`FILE_PURPOSE_MISMATCH`: the file has another purpose. `FILE_NOT_CONFIRMED`: its upload is not confirmed. Nothing changes.',
      type: ErrorResponseDto,
    }),
  )
}

export function AccountRemoveAvatarDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Remove the avatar',
      description:
        'Clears the avatar of the caller; its file is removed afterwards. Answers the same without an avatar.',
    }),
    ApiNoContentResponse({ description: 'The account has no avatar.' }),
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
