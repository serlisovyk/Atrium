import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Request } from 'express'
import { getEnv, type AppEnv } from '@common/config'
import { generateToken } from '@shared/utils'
import { isSameState } from './oauth.utils'
import type { OAuthStateStored, OAuthStateVerified } from './oauth.types'
import { readOAuthFlow, setOAuthFlowCookie } from './oauth.cookie'
import { OAuthStateError } from './oauth.errors'

@Injectable()
export class OAuthFlowStore {
  private readonly isCookieSecure: boolean

  constructor(configService: ConfigService<AppEnv, true>) {
    this.isCookieSecure = getEnv(configService, 'app.isProduction')
  }

  store(
    request: Request,
    codeVerifier?: unknown,
    _state?: unknown,
    _meta?: unknown,
    done?: OAuthStateStored,
  ): void {
    const { res: response } = request

    if (!response || typeof codeVerifier !== 'string') {
      done?.(new OAuthStateError(), null)

      return
    }

    const state = generateToken()

    setOAuthFlowCookie(response, { state, codeVerifier }, this.isCookieSecure)

    done?.(null, state)
  }

  verify(request: Request, providedState: unknown, done: OAuthStateVerified): void {
    const flow = readOAuthFlow(request)

    if (!flow || !isSameState(flow.state, providedState)) {
      done(new OAuthStateError(), false, null)

      return
    }

    done(null, flow.codeVerifier, null)
  }
}
