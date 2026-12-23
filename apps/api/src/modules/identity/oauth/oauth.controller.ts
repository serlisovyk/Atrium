import { Controller, Get, Query, Req, Res, UseGuards } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Response } from 'express'
import { LOGIN_RATE_LIMIT, Public, setRefreshCookie } from '@modules/identity/auth'
import { getEnv, type AppEnv } from '@common/config'
import { RateLimit } from '@common/throttler'
import { OAuthService } from './oauth.service'
import { OAuthCallbackQueryDto } from './oauth.dto'
import { OAuthGuard } from './oauth.guard'
import {
  OAuthCallbackDocs,
  OAuthProvidersDocs,
  OAuthStartDocs,
  OAuthTagDocs,
} from './oauth.swagger'
import { OAUTH_PROVIDERS_RATE_LIMIT } from './oauth.constants'
import type { OAuthRequest } from './oauth.types'

@OAuthTagDocs()
@Controller('auth/oauth')
export class OAuthController {
  private readonly isCookieSecure: boolean

  constructor(
    private readonly oauthService: OAuthService,
    configService: ConfigService<AppEnv, true>,
  ) {
    this.isCookieSecure = getEnv(configService, 'app.isProduction')
  }

  @OAuthProvidersDocs()
  @Public()
  @RateLimit(OAUTH_PROVIDERS_RATE_LIMIT)
  @Get()
  listProviders() {
    return this.oauthService.listProviders()
  }

  @OAuthStartDocs()
  @Public()
  @UseGuards(OAuthGuard)
  @RateLimit(LOGIN_RATE_LIMIT)
  @Get(':provider')
  start(@Req() request: OAuthRequest, @Res() response: Response) {
    return this.finish(request, response)
  }

  @OAuthCallbackDocs()
  @Public()
  @UseGuards(OAuthGuard)
  @RateLimit(LOGIN_RATE_LIMIT)
  @Get(':provider/callback')
  complete(
    @Query() _query: OAuthCallbackQueryDto,
    @Req() request: OAuthRequest,
    @Res() response: Response,
  ) {
    return this.finish(request, response)
  }

  private async finish(
    { oauthOutcome }: OAuthRequest,
    response: Response,
  ): Promise<void> {
    const completion = await this.oauthService.complete(oauthOutcome)

    const { redirectUrl, refreshToken } = completion

    if (refreshToken) {
      setRefreshCookie(response, refreshToken, this.isCookieSecure)
    }

    response.redirect(redirectUrl)
  }
}
