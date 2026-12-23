import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { ThrottlerModule } from '@common/throttler'
import { OAuthController } from './oauth.controller'
import { OAuthService } from './oauth.service'
import { OAuthRepository } from './oauth.repository'
import { OAuthGuard } from './oauth.guard'
import { GithubStrategy, toGithubStrategy } from './github'
import { GoogleStrategy, toGoogleStrategy } from './google'
import { OAuthFlowStore } from './oauth.store'

@Module({
  imports: [ThrottlerModule, SessionsModule, UsersModule],
  controllers: [OAuthController],
  providers: [
    OAuthRepository,
    OAuthService,
    OAuthFlowStore,
    OAuthGuard,
    {
      provide: GithubStrategy,
      useFactory: toGithubStrategy,
      inject: [ConfigService, OAuthFlowStore],
    },
    {
      provide: GoogleStrategy,
      useFactory: toGoogleStrategy,
      inject: [ConfigService, OAuthFlowStore],
    },
  ],
})
export class OAuthModule {}
