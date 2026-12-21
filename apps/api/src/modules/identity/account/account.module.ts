import { Module } from '@nestjs/common'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { AuditModule } from '@modules/platform/audit'
import { ThrottlerModule } from '@common/throttler'
import { AccountController } from './account.controller'
import { AccountMcp } from './account.mcp'
import { AccountService } from './account.service'

@Module({
  imports: [ThrottlerModule, AuditModule, SessionsModule, UsersModule],
  controllers: [AccountController],
  providers: [AccountService, AccountMcp],
})
export class AccountModule {}
