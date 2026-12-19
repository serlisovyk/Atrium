import type { INestApplicationContext } from '@nestjs/common'
import { getConfigService, getEnv } from '@common/config'
import { AdminAccountsService } from './accounts.service'

export function toResetUrl(webUrl: string, token: string): string {
  return `${webUrl}/reset/${token}`
}

export async function createAdminResetUrl(
  context: INestApplicationContext,
  email: string | undefined,
): Promise<string> {
  const configService = getConfigService(context)

  const webUrl = getEnv(configService, 'app.webUrl')

  const adminAccountsService = context.get(AdminAccountsService, { strict: false })

  const { token } = await adminAccountsService.createConsoleResetLink(email)

  return toResetUrl(webUrl, token)
}
