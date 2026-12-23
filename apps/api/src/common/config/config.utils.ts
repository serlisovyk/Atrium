import type { INestApplicationContext } from '@nestjs/common'
import { ConfigService, type Path, type PathValue } from '@nestjs/config'
import { envSchema } from './config.schema'
import { NODE_ENV, QUEUE_PREFIX, TEST_QUEUE_PREFIX } from './config.constants'
import type {
  AppConfig,
  AppEnv,
  AuthConfig,
  OAuthConfig,
  OAuthCredentials,
  QueueConfig,
  RawEnv,
  StorageConfig,
} from './config.types'

export function getConfigService(
  context: INestApplicationContext,
): ConfigService<AppEnv, true> {
  return context.get<ConfigService<AppEnv, true>>(ConfigService)
}

export function getEnv<P extends Path<AppEnv>>(
  configService: ConfigService<AppEnv, true>,
  key: P,
): PathValue<AppEnv, P> {
  return configService.get(key, { infer: true })
}

export function toAppConfig(env: RawEnv): AppConfig {
  return {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    isProduction: env.NODE_ENV === NODE_ENV.PRODUCTION,
    webUrl: env.WEB_URL,
    trustedProxies: env.TRUST_PROXY,
    logLevel: env.LOG_LEVEL,
  }
}

export function toQueueConfig(env: RawEnv): QueueConfig {
  return {
    prefix: env.NODE_ENV === NODE_ENV.TEST ? TEST_QUEUE_PREFIX : QUEUE_PREFIX,
  }
}

export function toAuthConfig(env: RawEnv): AuthConfig {
  return {
    jwtAccessSecret: env.JWT_ACCESS_SECRET,
    adminEmails: env.ADMIN_EMAILS,
  }
}

function toOAuthCredentials(
  clientId: string,
  clientSecret: string,
): OAuthCredentials | null {
  if (!clientId) return null

  return { clientId, clientSecret }
}

export function toOAuthConfig(env: RawEnv): OAuthConfig {
  const github = toOAuthCredentials(env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET)

  const google = toOAuthCredentials(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET)

  return { github, google }
}

export function toStorageConfig(env: RawEnv): StorageConfig {
  return {
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
  }
}

export function toAppEnv(env: RawEnv): AppEnv {
  return {
    app: toAppConfig(env),
    database: { url: env.DATABASE_URL },
    redis: { url: env.REDIS_URL },
    queue: toQueueConfig(env),
    auth: toAuthConfig(env),
    oauth: toOAuthConfig(env),
    storage: toStorageConfig(env),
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
