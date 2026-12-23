import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { FailureLimiterModule } from '@common/failure-limiter'
import { JwtModule } from '@common/jwt'
import { ThrottlerModule } from '@common/throttler'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { AuthGuard } from './auth.guard'
import { DeletedUsersModule } from './deleted-users'

@Module({
  imports: [
    JwtModule,
    FailureLimiterModule,
    ThrottlerModule,
    SessionsModule,
    UsersModule,
    DeletedUsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}
