import { API_BASE_URL } from '@shared/api'
import { MCP_PATH } from '../../constants'

export function buildMcpUrl(origin: string) {
  return `${origin}${API_BASE_URL}${MCP_PATH}`
}
