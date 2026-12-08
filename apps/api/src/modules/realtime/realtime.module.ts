import { Module } from '@nestjs/common'
import { JwtModule } from '@common/jwt'
import { SessionsModule } from '@modules/sessions'
import { UsersModule } from '@modules/users'
import { RealtimeAccessService } from './realtime-access.service'
import { RealtimeAuthService } from './realtime-auth.service'
import { RealtimeGateway } from './realtime.gateway'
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
