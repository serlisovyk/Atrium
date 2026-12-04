import type { ConfigService, Path, PathValue } from '@nestjs/config'
import type { AppEnv } from './env.types'

export function getEnv<P extends Path<AppEnv>>(
  configService: ConfigService<AppEnv, true>,
  key: P,
): PathValue<AppEnv, P> {
  return configService.get(key, { infer: true })
}
