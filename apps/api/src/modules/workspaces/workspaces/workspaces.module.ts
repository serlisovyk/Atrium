import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { AuditModule } from '@modules/platform/audit'
import { ProjectsModule } from '@modules/tracker/projects'
import { MembersModule } from '@modules/workspaces/members'
import { WorkspacesController } from './workspaces.controller'
import { WorkspacesService } from './workspaces.service'
import { WorkspacesRepository } from './workspaces.repository'

@Module({
  imports: [AuditModule, UsersModule, ProjectsModule, MembersModule],
  controllers: [WorkspacesController],
  providers: [WorkspacesService, WorkspacesRepository],
})
export class WorkspacesModule {}
