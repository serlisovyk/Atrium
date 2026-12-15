import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { PasswordResetModule } from '@modules/identity/password-reset'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { AdminController } from './admin.controller'
import { AdminService } from './admin.service'

@Module({
  imports: [AuditModule, PasswordResetModule, SessionsModule, UsersModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
