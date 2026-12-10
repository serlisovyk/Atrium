import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Res,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Response } from 'express'
import {
  clearRefreshCookie,
  CurrentUser,
  type AuthUser,
} from '@modules/identity/auth'
import { getEnv, type AppEnv } from '@common/config'
import { RateLimit } from '@common/throttler'
import { AccountService } from './account.service'
import { ChangePasswordRequestDto, UpdateAccountRequestDto } from './account.dto'
import {
  AccountChangePasswordDocs,
  AccountGetDocs,
  AccountLogOutAllDocs,
  AccountTagDocs,
  AccountUpdateDocs,
} from './account.swagger'
import { PASSWORD_CHANGE_RATE_LIMIT } from './account.constants'

@AccountTagDocs()
@Controller('account')
export class AccountController {
  private readonly isCookieSecure: boolean

  constructor(
    private readonly accountService: AccountService,
    configService: ConfigService<AppEnv, true>,
  ) {
    this.isCookieSecure = getEnv(configService, 'app.isProduction')
  }

  @AccountGetDocs()
  @Get()
  getAccount(@CurrentUser() user: AuthUser) {
    return this.accountService.getAccount(user.id)
  }

  @AccountUpdateDocs()
  @Patch()
  updateAccount(
    @CurrentUser() user: AuthUser,
    @Body() body: UpdateAccountRequestDto,
  ) {
    return this.accountService.updateAccount(user.id, body)
  }

  @AccountChangePasswordDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @RateLimit(PASSWORD_CHANGE_RATE_LIMIT)
  @Post('password')
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() body: ChangePasswordRequestDto,
  ) {
    await this.accountService.changePassword(user.id, user.sessionId, body)
  }

  @AccountLogOutAllDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout-all')
  async logOutAll(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.accountService.logOutAll(user.id)

    clearRefreshCookie(response, this.isCookieSecure)
  }
}
