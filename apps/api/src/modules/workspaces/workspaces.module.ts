import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { UsersModule } from '@modules/users'
import { WorkspaceAuditController } from './workspace-audit.controller'
import { WorkspacesController } from './workspaces.controller'
import { WorkspacesService } from './workspaces.service'

@Module({
  imports: [AuditModule, UsersModule],
  controllers: [WorkspacesController, WorkspaceAuditController],
  providers: [WorkspacesService],
})
export class WorkspacesModule {}
