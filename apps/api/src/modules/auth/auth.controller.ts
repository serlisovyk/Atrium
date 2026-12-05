import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Response } from 'express'
import type { AuthResponse } from '@atrium/shared'
import { getEnv, type AppEnv } from '@common/config'
import { setRefreshCookie } from './auth.cookie'
import { LoginRequestDto, RegisterRequestDto } from './auth.dto'
import { AuthService } from './auth.service'
import {
  AuthLoginDocs,
  AuthMeDocs,
  AuthRegisterDocs,
  AuthTagDocs,
} from './auth.swagger'
import type { AuthResult, AuthUser } from './auth.types'
import { CurrentUser } from './current-user.decorator'
import { Public } from './public.decorator'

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
  @Post('login')
  async login(
    @Body() body: LoginRequestDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(body)

    return this.startSession(response, result)
  }

  @AuthMeDocs()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user)
  }

  private startSession(
    response: Response,
    { refreshToken, ...authResponse }: AuthResult,
  ): AuthResponse {
    setRefreshCookie(response, refreshToken, this.isCookieSecure)

    return authResponse
  }
}
