import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@common/jwt'
import { ThrottlerModule } from '@common/throttler'
import { UsersModule } from '@modules/users'
import { AuthController } from './auth.controller'
import { AuthGuard } from './auth.guard'
import { AuthService } from './auth.service'
import { SessionService } from './session.service'

@Module({
  imports: [JwtModule, ThrottlerModule, UsersModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionService,
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AuthModule {}
