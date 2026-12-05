import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@common/jwt'
import { ThrottlerModule } from '@common/throttler'
import { SessionsModule } from '@modules/sessions'
import { UsersModule } from '@modules/users'
import { AuthController } from './auth.controller'
import { AuthGuard } from './auth.guard'
import { AuthService } from './auth.service'

@Module({
  imports: [JwtModule, ThrottlerModule, SessionsModule, UsersModule],
  controllers: [AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}
