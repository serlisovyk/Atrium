import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { RealtimeModule } from '@modules/realtime'
import { ThrottlerModule } from '@common/throttler'
import { PasswordResetController } from './password-reset.controller'
import { PasswordResetService } from './password-reset.service'

@Module({
  imports: [
    ThrottlerModule,
    AuditModule,
    RealtimeModule,
    SessionsModule,
    UsersModule,
  ],
  controllers: [PasswordResetController],
  providers: [PasswordResetService],
  exports: [PasswordResetService],
})
export class PasswordResetModule {}
