import type { ConfigService, Path, PathValue } from '@nestjs/config'
import { envSchema } from './config.schema'
import { NODE_ENV, QUEUE_PREFIX, TEST_QUEUE_PREFIX } from './config.constants'
import type { AppConfig, AppEnv, QueueConfig, RawEnv } from './config.types'

export function getEnv<P extends Path<AppEnv>>(
  configService: ConfigService<AppEnv, true>,
  key: P,
): PathValue<AppEnv, P> {
  return configService.get(key, { infer: true })
}

export function toAppConfig(env: RawEnv): AppConfig {
  return {
    logLevel: env.LOG_LEVEL,
    isProduction: env.NODE_ENV === NODE_ENV.PRODUCTION,
  }
}

export function toQueueConfig(env: RawEnv): QueueConfig {
  return {
    prefix: env.NODE_ENV === NODE_ENV.TEST ? TEST_QUEUE_PREFIX : QUEUE_PREFIX,
  }
}

export function toAppEnv(env: RawEnv): AppEnv {
  return {
    app: toAppConfig(env),
    database: { url: env.DATABASE_URL },
    redis: { url: env.REDIS_URL },
    queue: toQueueConfig(env),
    backup: { directory: env.BACKUP_DIR },
  }
}

export function validateEnv(source: Record<string, unknown>): AppEnv {
  const result = envSchema.safeParse(source)

  if (!result.success) {
    const issues = result.error.issues.map(
      ({ path, message }) => `  - ${path.join('.')}: ${message}`,
    )

    throw new Error(`Invalid environment configuration:\n${issues.join('\n')}`)
  }

  return toAppEnv(result.data)
}
