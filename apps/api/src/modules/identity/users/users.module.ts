import { Module } from '@nestjs/common'
import { AvatarUrlsModule } from '@modules/platform/files/avatars'
import { PasswordsService } from './passwords.service'
import { ServerAdminsService } from './server-admins.service'
import { UsersService } from './users.service'
import { UsersRepository } from './users.repository'

@Module({
  imports: [AvatarUrlsModule],
  providers: [UsersRepository, UsersService, ServerAdminsService, PasswordsService],
  exports: [UsersService, ServerAdminsService, PasswordsService],
})
export class UsersModule {}
