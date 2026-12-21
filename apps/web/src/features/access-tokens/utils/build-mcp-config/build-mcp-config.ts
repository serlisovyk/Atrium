import { BEARER_PREFIX } from '@shared/api'
import { MCP_SERVER_NAME, TOKEN_PLACEHOLDER } from '../../constants'

const JSON_INDENT = 2

export function buildMcpConfig(url: string) {
  const config = {
    mcpServers: {
      [MCP_SERVER_NAME]: {
        type: 'http',
        url,
        headers: { Authorization: `${BEARER_PREFIX} ${TOKEN_PLACEHOLDER}` },
      },
    },
  }

  return JSON.stringify(config, null, JSON_INDENT)
}
