import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common'
import { RateLimit } from '@common/throttler'
import { Public } from '@modules/auth'
import { PASSWORD_RESET_RATE_LIMIT } from './password-reset.constants'
import {
  PasswordResetTokenParamsDto,
  ResetPasswordRequestDto,
} from './password-reset.dto'
import { PasswordResetService } from './password-reset.service'
import {
  PasswordResetResetDocs,
  PasswordResetStatusDocs,
  PasswordResetTagDocs,
} from './password-reset.swagger'

@PasswordResetTagDocs()
@Controller('password-reset/:token')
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
