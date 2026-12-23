import { PassportStrategy } from '@nestjs/passport'
import { Strategy, type StrategyOptions } from 'passport-github2'
import { OAUTH_PROVIDER } from '@atrium/shared'
import type { OAuthCredentials } from '@common/config'
import { toRedirectUri, toTokenExchange } from '../oauth.utils'
import type { OAuthProfile, OAuthProfileDone } from '../oauth.types'
import type { OAuthFlowStore } from '../oauth.store'
import { fetchGithubProfile } from './github.utils'
import {
  GITHUB_AUTHORIZATION_URL,
  GITHUB_SCOPE,
  GITHUB_TOKEN_URL,
} from './github.constants'

export class GithubStrategy extends PassportStrategy(
  Strategy,
  OAUTH_PROVIDER.GITHUB,
) {
  constructor(credentials: OAuthCredentials, webUrl: string, store: OAuthFlowStore) {
    const { clientId, clientSecret } = credentials

    const options: StrategyOptions = {
      clientID: clientId,
      clientSecret,
      callbackURL: toRedirectUri(webUrl, OAUTH_PROVIDER.GITHUB),
      authorizationURL: GITHUB_AUTHORIZATION_URL,
      tokenURL: GITHUB_TOKEN_URL,
      scope: GITHUB_SCOPE,
      scopeSeparator: ' ',
      pkce: true,
    }

    super(Object.assign(options, { store }))

    const getOAuthAccessToken = toTokenExchange(GITHUB_TOKEN_URL, credentials)

    Object.assign(this._oauth2, { getOAuthAccessToken })
  }

  override userProfile(accessToken: string, done: OAuthProfileDone): void {
    fetchGithubProfile(accessToken).then((profile) => done(null, profile), done)
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: OAuthProfile,
  ): OAuthProfile {
    return profile
  }
}
