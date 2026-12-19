import type { INestApplicationContext } from '@nestjs/common'
import { getConfigService, getEnv } from '@common/config'
import { AdminService } from './admin.service'

export function toResetUrl(webUrl: string, token: string): string {
  return `${webUrl}/reset/${token}`
}

export async function createAdminResetUrl(
  context: INestApplicationContext,
): Promise<string> {
  const configService = getConfigService(context)

  const webUrl = getEnv(configService, 'app.webUrl')

  const adminService = context.get(AdminService, { strict: false })

  const { token } = await adminService.createConsoleResetLink()

  return toResetUrl(webUrl, token)
}
