import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { RealtimeModule } from '@modules/realtime'
import { TaskHistoryModule } from '@modules/tracker/tasks/history'
import { MembersController } from './members.controller'
import { MembersService } from './members.service'

@Module({
  imports: [RealtimeModule, AuditModule, TaskHistoryModule],
  controllers: [MembersController],
  providers: [MembersService],
})
export class MembersModule {}
