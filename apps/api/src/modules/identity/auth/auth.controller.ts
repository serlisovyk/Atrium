import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Request, Response } from 'express'
import type { AuthResponse } from '@atrium/shared'
import { getEnv, type AppEnv } from '@common/config'
import { TooManyFailuresException } from '@common/failure-limiter'
import { RateLimit } from '@common/throttler'
import { RATE_LIMIT_RETRY_AFTER_HEADER } from '@shared/constants'
import { AuthService } from './auth.service'
import { LoginRequestDto, RegisterRequestDto } from './auth.dto'
import { CurrentUser } from './current-user.decorator'
import { Public } from './public.decorator'
import {
  AuthLoginDocs,
  AuthLogoutDocs,
  AuthMeDocs,
  AuthRefreshDocs,
  AuthRegisterDocs,
  AuthTagDocs,
} from './auth.swagger'
import {
  LOGIN_RATE_LIMIT,
  REFRESH_RATE_LIMIT,
  REGISTER_RATE_LIMIT,
} from './auth.constants'
import type { AuthResult, AuthUser } from './auth.types'
import {
  clearRefreshCookie,
  readRefreshToken,
  setRefreshCookie,
} from './auth.cookie'

@AuthTagDocs()
@Controller('auth')
export class AuthController {
  private readonly isCookieSecure: boolean

  constructor(
    private readonly authService: AuthService,
    configService: ConfigService<AppEnv, true>,
  ) {
    this.isCookieSecure = getEnv(configService, 'app.isProduction')
  }

  @AuthRegisterDocs()
  @Public()
  @RateLimit(REGISTER_RATE_LIMIT)
  @Post('register')
  async register(
    @Body() body: RegisterRequestDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.register(body)

    return this.startSession(response, result)
  }

  @AuthLoginDocs()
  @Public()
  @HttpCode(HttpStatus.OK)
  @RateLimit(LOGIN_RATE_LIMIT)
  @Post('login')
  async login(
    @Body() body: LoginRequestDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      const result = await this.authService.login(body)

      return this.startSession(response, result)
    } catch (error) {
      if (error instanceof TooManyFailuresException) {
        response.setHeader(
          RATE_LIMIT_RETRY_AFTER_HEADER,
          String(error.retryAfterSeconds),
        )
      }

      throw error
    }
  }

  @AuthLogoutDocs()
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(readRefreshToken(request))

    clearRefreshCookie(response, this.isCookieSecure)
  }

  @AuthRefreshDocs()
  @Public()
  @HttpCode(HttpStatus.OK)
  @RateLimit(REFRESH_RATE_LIMIT)
  @Post('refresh')
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      const result = await this.authService.refresh(readRefreshToken(request))

      return this.startSession(response, result)
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        clearRefreshCookie(response, this.isCookieSecure)
      }

      throw error
    }
  }

  @AuthMeDocs()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user)
  }

  private startSession(response: Response, result: AuthResult): AuthResponse {
    const { refreshToken, ...authResponse } = result

    setRefreshCookie(response, refreshToken, this.isCookieSecure)

    return authResponse
  }
}
