import type { ConfigService, Path, PathValue } from '@nestjs/config'
import type { AppEnv } from './env.types'

export function getEnv<P extends Path<AppEnv>>(
  configService: ConfigService<AppEnv, true>,
  key: P,
): PathValue<AppEnv, P> {
  return configService.get(key, { infer: true })
}

export function groupEnvByDomain(source: Record<string, unknown>) {
  return {
    app: {
      NODE_ENV: source.NODE_ENV,
      PORT: source.PORT,
    },
    database: {
      DATABASE_URL: source.DATABASE_URL,
    },
  }
}
