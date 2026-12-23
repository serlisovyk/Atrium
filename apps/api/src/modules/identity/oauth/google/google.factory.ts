import type { ConfigService } from '@nestjs/config'
import { getEnv, type AppEnv } from '@common/config'
import type { OAuthFlowStore } from '../oauth.store'
import { GoogleStrategy } from './google.strategy'

export function toGoogleStrategy(
  configService: ConfigService<AppEnv, true>,
  store: OAuthFlowStore,
): GoogleStrategy | null {
  const credentials = getEnv(configService, 'oauth.google')

  if (!credentials) return null

  const webUrl = getEnv(configService, 'app.webUrl')

  return new GoogleStrategy(credentials, webUrl, store)
}
