import type { INestApplicationContext } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { getEnv, type AppEnv } from '@common/config'
import { AdminService } from './admin.service'

export async function createAdminResetUrl(
  context: INestApplicationContext,
): Promise<string> {
  const configService = context.get<ConfigService<AppEnv, true>>(ConfigService)

  const webUrl = getEnv(configService, 'app.webUrl')

  const adminService = context.get(AdminService, { strict: false })

  const { token } = await adminService.createConsoleResetLink()

  return `${webUrl}/reset/${token}`
}
