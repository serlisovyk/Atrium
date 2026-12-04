import type { ConfigService } from '@nestjs/config'
import { getEnv, type AppEnv } from '@common/config'
import { DATABASE_CONNECTION_TIMEOUT_MS } from './prisma.constants'

export function getPrismaConfig(configService: ConfigService<AppEnv, true>) {
  return {
    connectionString: getEnv(configService, 'database.DATABASE_URL'),
    connectionTimeoutMillis: DATABASE_CONNECTION_TIMEOUT_MS,
  }
}
