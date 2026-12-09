import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { PasswordResetModule } from '@modules/password-reset'
import { RealtimeModule } from '@modules/realtime'
import { SessionsModule } from '@modules/sessions'
import { UsersModule } from '@modules/users'
import { AdminController } from './admin.controller'
import { AdminService } from './admin.service'

@Module({
  imports: [
    AuditModule,
    PasswordResetModule,
    RealtimeModule,
    SessionsModule,
    UsersModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
