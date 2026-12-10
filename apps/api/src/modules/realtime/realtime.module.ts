import { Module } from '@nestjs/common'
import { SessionsModule } from '@modules/identity/sessions'
import { UsersModule } from '@modules/identity/users'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { JwtModule } from '@common/jwt'
import { RealtimeGateway } from './realtime.gateway'
import { RealtimeAuthService } from './realtime-auth.service'
import { RealtimeService } from './realtime.service'

@Module({
  imports: [JwtModule, SessionsModule, UsersModule, ProjectAccessModule],
  providers: [RealtimeGateway, RealtimeAuthService, RealtimeService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
