import type { ConfigService } from '@nestjs/config'
import type { McpModuleOptions } from '@nestjs/mcp'
import type { AccessTokensService } from '@modules/identity/access-tokens'
import { getEnv, type AppEnv } from '@common/config'
import { API_NAME, API_PREFIX, API_VERSION } from '@shared/constants'
import { toMcpAuthInfo, toMcpResource } from './mcp.utils'

export function getMcpConfig(
  configService: ConfigService<AppEnv, true>,
  accessTokensService: AccessTokensService,
): McpModuleOptions {
  const webUrl = getEnv(configService, 'app.webUrl')

  const resource = toMcpResource(webUrl, API_PREFIX)

  return {
    name: API_NAME,
    version: API_VERSION,
    auth: {
      resource: resource.href,
      authorizationServers: [webUrl],
      verifier: {
        verifyAccessToken: async (token: string) => {
          const owner = await accessTokensService.findActive(token)

          return owner ? toMcpAuthInfo(token, owner, resource) : null
        },
      },
    },
  }
}
