import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { RealtimeModule } from '@modules/realtime'
import { ProjectsModule } from '@modules/tracker/projects'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { MembersController } from './members.controller'
import { MembersService } from './members.service'
import { MembershipsRepository } from './memberships.repository'

@Module({
  imports: [
    RealtimeModule,
    AuditModule,
    ProjectsModule,
    TaskCascadeModule,
    TaskTimersModule,
  ],
  controllers: [MembersController],
  providers: [MembersService, MembershipsRepository],
  exports: [MembersService],
})
export class MembersModule {}
