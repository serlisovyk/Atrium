import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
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
import { AccountDeletionService } from './account-deletion.service'
import { AccountService } from './account.service'
import {
  ChangePasswordRequestDto,
  DeleteAccountRequestDto,
  SetAvatarRequestDto,
  UpdateAccountRequestDto,
} from './account.dto'
import {
  AccountChangePasswordDocs,
  AccountDeleteDocs,
  AccountGetDocs,
  AccountLogOutAllDocs,
  AccountRemoveAvatarDocs,
  AccountSetAvatarDocs,
  AccountTagDocs,
  AccountUpdateDocs,
} from './account.swagger'
import {
  ACCOUNT_DELETION_RATE_LIMIT,
  PASSWORD_CHANGE_RATE_LIMIT,
} from './account.constants'

@AccountTagDocs()
@Controller('account')
export class AccountController {
  private readonly isCookieSecure: boolean

  constructor(
    private readonly accountService: AccountService,
    private readonly accountDeletionService: AccountDeletionService,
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
    return this.accountService.changeAccount(user.id, body)
  }

  @AccountDeleteDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @RateLimit(ACCOUNT_DELETION_RATE_LIMIT)
  @Delete()
  async deleteAccount(
    @CurrentUser() user: AuthUser,
    @Body() body: DeleteAccountRequestDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.accountDeletionService.erase(user.id, body)

    clearRefreshCookie(response, this.isCookieSecure)
  }

  @AccountSetAvatarDocs()
  @Put('avatar')
  setAvatar(@CurrentUser() user: AuthUser, @Body() body: SetAvatarRequestDto) {
    return this.accountService.setAvatar(user.id, body.fileId)
  }

  @AccountRemoveAvatarDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('avatar')
  async removeAvatar(@CurrentUser() user: AuthUser) {
    await this.accountService.removeAvatar(user.id)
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
