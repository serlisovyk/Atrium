import { Module } from '@nestjs/common'
import { AccountModule } from '@modules/identity/account'
import { AdminModule } from '@modules/identity/admin'
import { AuthModule } from '@modules/identity/auth'
import { PasswordResetModule } from '@modules/identity/password-reset'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'

@Module({
  imports: [
    UsersModule,
    SessionsModule,
    AuthModule,
    AccountModule,
    AdminModule,
    PasswordResetModule,
  ],
})
export class IdentityModule {}
