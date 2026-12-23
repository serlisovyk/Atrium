import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiFoundResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { OAUTH_PROVIDER } from '@atrium/shared'
import { ErrorResponseDto } from '@common/errors'
import { RateLimitDocs } from '@common/throttler'
import { OAuthProvidersResponseDto } from './oauth.dto'

const PROVIDER_PARAM = {
  name: 'provider',
  enum: Object.values(OAUTH_PROVIDER),
  description: 'The provider to sign in through.',
}

function OAuthProviderDocs() {
  return applyDecorators(
    ApiParam(PROVIDER_PARAM),
    ApiNotFoundResponse({
      description: 'The provider is unknown or its sign-in is not set up.',
      type: ErrorResponseDto,
    }),
    RateLimitDocs(),
  )
}

export function OAuthTagDocs() {
  return ApiTags('Auth')
}

export function OAuthProvidersDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'List the providers a person can sign in through',
      description:
        'A public endpoint. It names the providers whose sign-in is set up on this server; without any the list is empty.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The enabled providers.',
      type: OAuthProvidersResponseDto,
    }),
    RateLimitDocs(),
  )
}

export function OAuthStartDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Start a sign-in through a provider',
      description:
        'A public endpoint the browser opens as a page: it redirects to the provider with a new state and PKCE challenge and keeps both in the `atrium_oauth` cookie for 10 minutes.',
    }),
    ApiFoundResponse({ description: 'A redirect to the provider.' }),
    OAuthProviderDocs(),
  )
}

export function OAuthCallbackDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Finish a sign-in through a provider',
      description:
        'A public endpoint the provider sends the browser back to, with `code` and `state`. It clears the `atrium_oauth` cookie, signs in the linked account or creates one for a verified email that no account has, and redirects to the web app.',
    }),
    ApiFoundResponse({
      description:
        'A redirect to the web app: with the `atrium_refresh` cookie to its root, or to `/login?error=<code>` with `DENIED`, `INVALID_STATE`, `EMAIL_NOT_VERIFIED`, `EMAIL_TAKEN`, `BANNED` or `PROVIDER_UNAVAILABLE`.',
    }),
    OAuthProviderDocs(),
  )
}
