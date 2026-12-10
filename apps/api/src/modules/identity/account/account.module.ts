import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { RealtimeModule } from '@modules/realtime'
import { ThrottlerModule } from '@common/throttler'
import { AccountController } from './account.controller'
import { AccountService } from './account.service'

@Module({
  imports: [
    ThrottlerModule,
    AuditModule,
    RealtimeModule,
    SessionsModule,
    UsersModule,
  ],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
