import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { AuditModule } from '@modules/platform/audit'
import { FileAssignmentModule } from '@modules/platform/files/assignment'
import { IconUrlsModule } from '@modules/platform/files/icons'
import { ProjectsModule } from '@modules/tracker/projects'
import { MembersModule } from '@modules/workspaces/members'
import { WorkspacesController } from './workspaces.controller'
import { WorkspacesMcp } from './workspaces.mcp'
import { WorkspacesCreateService } from './workspaces-create.service'
import { WorkspacesDepartureService } from './workspaces-departure.service'
import { WorkspacesIconService } from './workspaces-icon.service'
import { WorkspacesRemovalService } from './workspaces-removal.service'
import { WorkspacesService } from './workspaces.service'
import { WorkspacesRepository } from './workspaces.repository'

@Module({
  imports: [
    FileAssignmentModule,
    IconUrlsModule,
    AuditModule,
    UsersModule,
    ProjectsModule,
    MembersModule,
  ],
  controllers: [WorkspacesController],
  providers: [
    WorkspacesService,
    WorkspacesCreateService,
    WorkspacesDepartureService,
    WorkspacesIconService,
    WorkspacesRemovalService,
    WorkspacesRepository,
    WorkspacesMcp,
  ],
  exports: [WorkspacesDepartureService],
})
export class WorkspacesModule {}
