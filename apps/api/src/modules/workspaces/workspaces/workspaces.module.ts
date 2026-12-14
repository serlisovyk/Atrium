import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { UsersModule } from '@modules/identity/users'
import { RealtimeModule } from '@modules/realtime'
import { ProjectsModule } from '@modules/tracker/projects'
import { MembersModule } from '@modules/workspaces/members'
import { WorkspaceAuditController } from './workspace-audit.controller'
import { WorkspacesController } from './workspaces.controller'
import { WorkspacesService } from './workspaces.service'
import { WorkspacesRepository } from './workspaces.repository'

@Module({
  imports: [RealtimeModule, AuditModule, UsersModule, ProjectsModule, MembersModule],
  controllers: [WorkspacesController, WorkspaceAuditController],
  providers: [WorkspacesService, WorkspacesRepository],
})
export class WorkspacesModule {}
