import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/platform/audit'
import { ProjectsModule } from '@modules/tracker/projects'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { MembersController } from './members.controller'
import { MembersRoleService } from './members-role.service'
import { MembersService } from './members.service'
import { MembersRepository } from './members.repository'
import { ProjectMembersController, ProjectMembersService } from './project-members'

@Module({
  imports: [
    AuditModule,
    ProjectAccessModule,
    ProjectsModule,
    TaskCascadeModule,
    TaskTimersModule,
  ],
  controllers: [MembersController, ProjectMembersController],
  providers: [
    MembersService,
    MembersRoleService,
    MembersRepository,
    ProjectMembersService,
  ],
  exports: [MembersService],
})
export class MembersModule {}
