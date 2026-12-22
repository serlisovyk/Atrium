import type { INestApplication } from '@nestjs/common'
import type { AccessTokenScope } from '@atrium/shared'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { createToolCaller } from '@tests/support/http/mcp-client'

export const PROJECT_TOOL_SCOPES: AccessTokenScope[] = [
  'projects:read',
  'projects:write',
]

export const PROJECT_TOOL_INPUT = { slug: TEAM_SLUG, key: PROJECT_KEY }

export function createProjectToolCaller(app: INestApplication, api: ApiClient) {
  return createToolCaller(app, api, PROJECT_TOOL_SCOPES)
}
