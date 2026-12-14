import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { RealtimeModule } from '@modules/realtime'
import { FailureLimiterModule } from '@common/failure-limiter'
import { ThrottlerModule } from '@common/throttler'
import { PasswordResetController } from './password-reset.controller'
import { PasswordResetService } from './password-reset.service'
import { PasswordResetLinksRepository } from './password-reset-links.repository'

@Module({
  imports: [
    FailureLimiterModule,
    ThrottlerModule,
    AuditModule,
    RealtimeModule,
    SessionsModule,
    UsersModule,
  ],
  controllers: [PasswordResetController],
  providers: [PasswordResetLinksRepository, PasswordResetService],
  exports: [PasswordResetService],
})
export class PasswordResetModule {}
