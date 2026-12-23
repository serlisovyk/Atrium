import {
  Injectable,
  Logger,
  NotFoundException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AuthGuard } from '@nestjs/passport'
import type { Response } from 'express'
import { oauthParamsSchema, type OAuthProvider } from '@atrium/shared'
import { getEnv, type AppEnv } from '@common/config'
import {
  isCallbackWithoutAnswer,
  isSameState,
  toEnabledProviders,
  toFailureReason,
  toRefusal,
} from './oauth.utils'
import {
  OAUTH_CALLBACK_SUFFIX,
  OAUTH_GUARD_OPTIONS,
  OAUTH_PROVIDER_OFF_MESSAGE,
} from './oauth.constants'
import type { OAuthRequest } from './oauth.types'
import { clearOAuthFlowCookie, readOAuthFlow } from './oauth.cookie'
import { OAuthStateError } from './oauth.errors'

@Injectable()
export class OAuthGuard implements CanActivate {
  private readonly logger = new Logger(OAuthGuard.name)

  private readonly enabledProviders: Set<OAuthProvider>

  private readonly isCookieSecure: boolean

  constructor(configService: ConfigService<AppEnv, true>) {
    this.enabledProviders = toEnabledProviders(configService)
    this.isCookieSecure = getEnv(configService, 'app.isProduction')
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp()

    const request = http.getRequest<OAuthRequest>()

    const provider = this.findProvider(request)

    if (request.path.endsWith(OAUTH_CALLBACK_SUFFIX)) {
      clearOAuthFlowCookie(http.getResponse<Response>(), this.isCookieSecure)
    }

    if (isCallbackWithoutAnswer(request)) {
      this.refuseWithoutAnswer(request)

      return true
    }

    await this.runPassport(provider, context, request)

    return true
  }

  private findProvider({ params }: OAuthRequest): OAuthProvider {
    const { data } = oauthParamsSchema.safeParse(params)

    if (!data || !this.enabledProviders.has(data.provider)) {
      throw new NotFoundException(OAUTH_PROVIDER_OFF_MESSAGE)
    }

    return data.provider
  }

  private refuseWithoutAnswer(request: OAuthRequest): void {
    const flow = readOAuthFlow(request)

    const { state } = request.query

    const isOwnFlow = flow !== null && isSameState(flow.state, state)

    request.oauthOutcome = toRefusal(isOwnFlow ? null : new OAuthStateError())
  }

  private async runPassport(
    provider: OAuthProvider,
    context: ExecutionContext,
    request: OAuthRequest,
  ): Promise<void> {
    const PassportGuard = AuthGuard(provider)

    const passportGuard = new PassportGuard(OAUTH_GUARD_OPTIONS)

    try {
      await passportGuard.canActivate(context)
    } catch (error) {
      this.logger.warn(
        `The sign-in through ${provider} failed: ${toFailureReason(error)}`,
      )

      request.oauthOutcome = toRefusal(error)
    }
  }
}
