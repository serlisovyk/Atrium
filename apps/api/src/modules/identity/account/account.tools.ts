import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE, updateAccountRequestSchema } from '@atrium/shared'

export function AccountGetTool() {
  return Tool({
    name: 'get-my-account',
    description:
      'Get the account of the token owner: name, email, language, theme and the accessibility settings.',
    scopes: [ACCESS_TOKEN_SCOPE.ACCOUNT_READ],
    annotations: { readOnlyHint: true },
  })
}

export function AccountUpdateTool() {
  return Tool({
    name: 'update-my-settings',
    description:
      'Change the account of the token owner: name, language, theme and the accessibility settings. Send only what changes.',
    inputSchema: updateAccountRequestSchema,
    scopes: [ACCESS_TOKEN_SCOPE.ACCOUNT_WRITE],
  })
}
