import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { RealtimeModule } from '@modules/realtime'
import { ProjectsModule } from '@modules/tracker/projects'
import { TaskHistoryModule } from '@modules/tracker/tasks/history'
import { MembersController } from './members.controller'
import { MembersService } from './members.service'

@Module({
  imports: [RealtimeModule, AuditModule, TaskHistoryModule, ProjectsModule],
  controllers: [MembersController],
  providers: [MembersService],
})
export class MembersModule {}
