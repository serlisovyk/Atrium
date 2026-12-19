import { Module } from '@nestjs/common'
import { ServerAdminsService } from './server-admins.service'
import { UsersService } from './users.service'
import { UsersRepository } from './users.repository'

@Module({
  providers: [UsersRepository, UsersService, ServerAdminsService],
  exports: [UsersService, ServerAdminsService],
})
export class UsersModule {}
