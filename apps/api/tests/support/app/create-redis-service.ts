import { ConfigService } from '@nestjs/config'
import { validateEnv, type AppEnv } from '@common/config'
import { RedisService } from '@common/redis'
import { TEST_ENV } from '@tests/support/setup/test-env'

export const UNREACHABLE_REDIS_URL = 'redis://localhost:1'

export function createRedisService(redisUrl: string): RedisService {
  const configService = new ConfigService<AppEnv, true>(
    validateEnv({ ...TEST_ENV, REDIS_URL: redisUrl }),
  )

  return new RedisService(configService)
}
