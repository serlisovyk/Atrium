import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { AuditModule } from '@modules/audit'
import { TaskHistoryModule } from '@modules/task-history'
import { MembersController } from './members.controller'
import { MembersService } from './members.service'

@Module({
  imports: [RealtimeModule, AuditModule, TaskHistoryModule],
  controllers: [MembersController],
  providers: [MembersService],
})
export class MembersModule {}
