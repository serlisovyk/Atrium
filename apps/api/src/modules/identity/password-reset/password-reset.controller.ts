import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common'
import { Public } from '@modules/identity/auth'
import { RateLimit } from '@common/throttler'
import { PasswordResetService } from './password-reset.service'
import {
  PasswordResetTokenParamsDto,
  ResetPasswordRequestDto,
} from './password-reset.dto'
import {
  PasswordResetResetDocs,
  PasswordResetStatusDocs,
  PasswordResetTagDocs,
} from './password-reset.swagger'
import {
  PASSWORD_RESET_RATE_LIMIT,
  PASSWORD_RESET_SEGMENT,
} from './password-reset.constants'

@PasswordResetTagDocs()
@Controller(`${PASSWORD_RESET_SEGMENT}/:token`)
export class PasswordResetController {
  constructor(private readonly passwordResetService: PasswordResetService) {}

  @PasswordResetStatusDocs()
  @Public()
  @RateLimit(PASSWORD_RESET_RATE_LIMIT)
  @Get()
  getStatus(@Param() { token }: PasswordResetTokenParamsDto) {
    return this.passwordResetService.getStatus(token)
  }

  @PasswordResetResetDocs()
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @RateLimit(PASSWORD_RESET_RATE_LIMIT)
  @Post()
  async resetPassword(
    @Param() { token }: PasswordResetTokenParamsDto,
    @Body() { password }: ResetPasswordRequestDto,
  ) {
    await this.passwordResetService.resetPassword(token, password)
  }
}
