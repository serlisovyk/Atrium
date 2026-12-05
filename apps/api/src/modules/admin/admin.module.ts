import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/users'
import { AdminController } from './admin.controller'
import { AdminService } from './admin.service'

@Module({
  imports: [UsersModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
