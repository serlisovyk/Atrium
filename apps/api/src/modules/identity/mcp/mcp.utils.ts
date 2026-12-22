import { UnauthorizedException } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import type { AuthInfo } from '@modelcontextprotocol/server'
import { MS_PER_SECOND } from '@shared/constants'
import {
  MCP_AUTH_INFO_TTL_MS,
  MCP_HIDDEN_RESULT_KEYS,
  MCP_PATH,
  MCP_USER_ID_KEY,
} from './mcp.constants'
import type { McpTokenOwner } from './mcp.types'

export function toMcpResource(webUrl: string, apiPrefix: string): URL {
  return new URL(`${webUrl}/${apiPrefix}/${MCP_PATH}`)
}

export function toMcpAuthInfo(
  token: string,
  owner: McpTokenOwner,
  resource: URL,
): AuthInfo {
  return {
    token,
    clientId: owner.id,
    scopes: owner.scopes,
    expiresAt: Math.floor((Date.now() + MCP_AUTH_INFO_TTL_MS) / MS_PER_SECOND),
    resource,
    extra: { [MCP_USER_ID_KEY]: owner.userId },
  }
}

export function getMcpUserId({ authInfo }: McpContext): string {
  const userId = authInfo?.extra?.[MCP_USER_ID_KEY]

  if (typeof userId !== 'string') throw new UnauthorizedException()

  return userId
}

function dropHidden(key: string, value: unknown): unknown {
  return MCP_HIDDEN_RESULT_KEYS.includes(key) ? undefined : value
}

export function withoutFileUrls(result: unknown): unknown {
  if (result === undefined) return result

  return JSON.parse(JSON.stringify(result, dropHidden))
}
