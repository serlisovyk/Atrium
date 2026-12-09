import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@common/throttler'
import { AuditModule } from '@modules/audit'
import { RealtimeModule } from '@modules/realtime'
import { SessionsModule } from '@modules/sessions'
import { UsersModule } from '@modules/users'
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
