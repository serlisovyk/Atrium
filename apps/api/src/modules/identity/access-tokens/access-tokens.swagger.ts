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
import { UNAUTHORIZED_DESCRIPTION } from '@shared/constants'
import {
  AccessTokensResponseDto,
  CreateAccessTokenResponseDto,
} from './access-tokens.dto'

const TOKEN_ID_PARAM = {
  name: 'id',
  description: 'The id of an access token of the caller.',
} as const

const JWT_ONLY_NOTE =
  'Needs a login session: a personal access token `atr_…` is not accepted here.'

export function AccessTokensTagDocs() {
  return ApiTags('Access tokens')
}

export function AccessTokensCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Create a personal access token',
      description: `For an AI client that cannot log in. \`scopes\` is a non-empty list of distinct \`area:read\` / \`area:write\` values (account, workspaces, members, projects, tasks); \`expiresAt\` is a future date or \`null\` for no expiry. The secret \`atr_…\` is in this answer only: the server keeps its hash. A token never gives more than the role of its user and works on the MCP endpoint only. ${JWT_ONLY_NOTE}`,
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The secret, shown once, and the token item.',
      type: CreateAccessTokenResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'A field fails its rule (`details` maps it to a code): a blank or long name, no scopes, an unknown or repeated scope, an expiry in the past or missing. Nothing is saved.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function AccessTokensListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List the access tokens of the caller',
      description: `Newest first, in pages of \`pageSize\` (1 to 100, 50 by default) from \`page\`; \`total\` counts every token, revoked and expired ones included. Carries the name, the prefix, the scopes, the expiry, the last use and the revocation, never the secret. ${JWT_ONLY_NOTE}`,
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The tokens of the caller.',
      type: AccessTokensResponseDto,
    }),
    ApiBadRequestResponse({
      description: '`page` or `pageSize` is out of range.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function AccessTokensRevokeDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(TOKEN_ID_PARAM),
    ApiOperation({
      summary: 'Revoke an access token',
      description: `The token stops working at once and stays in the list as revoked; revoking it again changes nothing. ${JWT_ONLY_NOTE}`,
    }),
    ApiNoContentResponse({ description: 'The token is revoked.' }),
    ApiBadRequestResponse({
      description: 'The id is not a UUID.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: 'The token does not exist or belongs to another user.',
      type: ErrorResponseDto,
    }),
  )
}
