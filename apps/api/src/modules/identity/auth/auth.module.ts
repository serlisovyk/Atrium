import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { FailureLimiterModule } from '@common/failure-limiter'
import { JwtModule } from '@common/jwt'
import { ThrottlerModule } from '@common/throttler'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { JwtAuthGuard } from './jwt-auth.guard'
import { DeletedUsersModule } from './deleted-users'
import { JwtStrategy } from './jwt.strategy'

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
  providers: [
    AuthService,
    JwtStrategy,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AuthModule {}
