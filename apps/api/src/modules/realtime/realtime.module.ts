import { Module } from '@nestjs/common'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { JwtModule } from '@common/jwt'
import { RealtimeGateway } from './realtime.gateway'
import { RealtimeAccessService } from './realtime-access.service'
import { RealtimeAuthService } from './realtime-auth.service'
import { RealtimeService } from './realtime.service'

@Module({
  imports: [JwtModule, SessionsModule, UsersModule],
  providers: [
    RealtimeGateway,
    RealtimeAuthService,
    RealtimeAccessService,
    RealtimeService,
  ],
  exports: [RealtimeService],
})
export class RealtimeModule {}
