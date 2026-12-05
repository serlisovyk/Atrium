import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@common/throttler'
import { SessionsModule } from '@modules/sessions'
import { UsersModule } from '@modules/users'
import { PasswordResetController } from './password-reset.controller'
import { PasswordResetService } from './password-reset.service'

@Module({
  imports: [ThrottlerModule, SessionsModule, UsersModule],
  controllers: [PasswordResetController],
  providers: [PasswordResetService],
  exports: [PasswordResetService],
})
export class PasswordResetModule {}
