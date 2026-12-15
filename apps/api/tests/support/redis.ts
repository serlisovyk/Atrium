import { ConfigService } from '@nestjs/config'
import { validateEnv, type AppEnv } from '@common/config'
import { RedisService } from '@common/redis'

const DATABASE_URL = 'postgresql://atrium:atrium@localhost:5432/atrium'

const WEB_URL = 'http://localhost:5173'

const JWT_ACCESS_SECRET = 'test-access-secret-of-at-least-32-chars'

export const UNREACHABLE_REDIS_URL = 'redis://localhost:1'

export function createRedisService(redisUrl: string): RedisService {
  const configService = new ConfigService<AppEnv, true>(
    validateEnv({
      DATABASE_URL,
      REDIS_URL: redisUrl,
      WEB_URL,
      JWT_ACCESS_SECRET,
    }),
  )

  return new RedisService(configService)
}
