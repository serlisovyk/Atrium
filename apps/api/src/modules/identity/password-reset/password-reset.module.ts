import { Module } from '@nestjs/common'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { AuditModule } from '@modules/platform/audit'
import { FailureLimiterModule } from '@common/failure-limiter'
import { ThrottlerModule } from '@common/throttler'
import { PasswordResetController } from './password-reset.controller'
import { PasswordResetService } from './password-reset.service'
import { PasswordResetRepository } from './password-reset.repository'

@Module({
  imports: [
    FailureLimiterModule,
    ThrottlerModule,
    AuditModule,
    SessionsModule,
    UsersModule,
  ],
  controllers: [PasswordResetController],
  providers: [PasswordResetRepository, PasswordResetService],
  exports: [PasswordResetService],
})
export class PasswordResetModule {}
