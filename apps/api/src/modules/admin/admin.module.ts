import { Module } from '@nestjs/common'
import { SessionsModule } from '@modules/sessions'
import { UsersModule } from '@modules/users'
import { AdminController } from './admin.controller'
import { AdminService } from './admin.service'

@Module({
  imports: [SessionsModule, UsersModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
