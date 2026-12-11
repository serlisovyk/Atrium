import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { RealtimeModule } from '@modules/realtime'
import { ProjectsModule } from '@modules/tracker/projects'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { MembersController } from './members.controller'
import { MembersService } from './members.service'

@Module({
  imports: [RealtimeModule, AuditModule, ProjectsModule, TaskCascadeModule],
  controllers: [MembersController],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}
