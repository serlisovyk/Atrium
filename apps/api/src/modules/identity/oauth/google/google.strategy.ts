import { PassportStrategy } from '@nestjs/passport'
import { Strategy, type StrategyOptions } from 'passport-google-oauth20'
import { OAUTH_PROVIDER } from '@atrium/shared'
import type { OAuthCredentials } from '@common/config'
import { toStrategyOptions, toTokenExchange } from '../oauth.utils'
import type { OAuthProfile, OAuthProfileDone } from '../oauth.types'
import type { OAuthFlowStore } from '../oauth.store'
import { fetchGoogleProfile } from './google.utils'
import {
  GOOGLE_AUTHORIZATION_URL,
  GOOGLE_SCOPE,
  GOOGLE_TOKEN_URL,
} from './google.constants'

export class GoogleStrategy extends PassportStrategy(
  Strategy,
  OAUTH_PROVIDER.GOOGLE,
) {
  constructor(credentials: OAuthCredentials, webUrl: string, store: OAuthFlowStore) {
    const options: StrategyOptions = {
      ...toStrategyOptions(OAUTH_PROVIDER.GOOGLE, credentials, webUrl),
      authorizationURL: GOOGLE_AUTHORIZATION_URL,
      tokenURL: GOOGLE_TOKEN_URL,
      scope: GOOGLE_SCOPE,
    }

    super(Object.assign(options, { store }))

    const getOAuthAccessToken = toTokenExchange(GOOGLE_TOKEN_URL, credentials)

    Object.assign(this._oauth2, { getOAuthAccessToken })
  }

  override userProfile(accessToken: string, done: OAuthProfileDone): void {
    fetchGoogleProfile(accessToken).then((profile) => done(null, profile), done)
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: OAuthProfile,
  ): OAuthProfile {
    return profile
  }
}
