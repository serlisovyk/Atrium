import { Module } from '@nestjs/common'
import { AccessTokensModule } from '@modules/identity/access-tokens'
import { AccountModule } from '@modules/identity/account'
import { AuthModule } from '@modules/identity/auth'
import { McpModule } from '@modules/identity/mcp'
import { OAuthModule } from '@modules/identity/oauth'
import { PasswordResetModule } from '@modules/identity/password-reset'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'

@Module({
  imports: [
    UsersModule,
    SessionsModule,
    AuthModule,
    OAuthModule,
    AccountModule,
    AccessTokensModule,
    McpModule,
    PasswordResetModule,
  ],
})
export class IdentityModule {}
