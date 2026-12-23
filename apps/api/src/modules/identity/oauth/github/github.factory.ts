import type { ConfigService } from '@nestjs/config'
import { getEnv, type AppEnv } from '@common/config'
import type { OAuthFlowStore } from '../oauth.store'
import { GithubStrategy } from './github.strategy'

export function toGithubStrategy(
  configService: ConfigService<AppEnv, true>,
  store: OAuthFlowStore,
): GithubStrategy | null {
  const credentials = getEnv(configService, 'oauth.github')

  if (!credentials) return null

  const webUrl = getEnv(configService, 'app.webUrl')

  return new GithubStrategy(credentials, webUrl, store)
}
