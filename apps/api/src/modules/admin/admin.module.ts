import { Module } from '@nestjs/common'
import { PasswordResetModule } from '@modules/password-reset'
import { SessionsModule } from '@modules/sessions'
import { UsersModule } from '@modules/users'
import { AdminController } from './admin.controller'
import { AdminService } from './admin.service'

@Module({
  imports: [PasswordResetModule, SessionsModule, UsersModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
