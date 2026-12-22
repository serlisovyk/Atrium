import type { INestApplication } from '@nestjs/common'
import { connectMcpClient } from '@nestjs/mcp/testing'
import type { CallToolResult } from '@modelcontextprotocol/client'
import {
  createAccessTokenResponseSchema,
  type AccessTokenScope,
} from '@atrium/shared'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

export async function createToken(
  api: ApiClient,
  userId: string,
  scopes: AccessTokenScope[],
) {
  const response = await api.as(userId).post(API_ROUTES.account.accessTokens(), {
    name: 'Claude',
    scopes,
    expiresAt: null,
  })

  return createAccessTokenResponseSchema.parse(response.body)
}

export async function connectWithToken(
  app: INestApplication,
  api: ApiClient,
  userId: string,
  scopes: AccessTokenScope[],
) {
  const { token } = await createToken(api, userId, scopes)

  return connectMcpClient(app, { token })
}

export function textOf({ content }: CallToolResult): string {
  const [item] = content

  return item?.type === 'text' ? item.text : ''
}
