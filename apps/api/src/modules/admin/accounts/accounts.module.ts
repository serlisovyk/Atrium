import { Module } from '@nestjs/common'
import { PasswordResetModule } from '@modules/identity/password-reset'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { AuditModule } from '@modules/platform/audit'
import { AdminAccountsController } from './accounts.controller'
import { AdminAccountsService } from './accounts.service'

@Module({
  imports: [AuditModule, PasswordResetModule, SessionsModule, UsersModule],
  controllers: [AdminAccountsController],
  providers: [AdminAccountsService],
})
export class AdminAccountsModule {}
