import { Global, Module } from '@nestjs/common'
import { WorkspaceAccessService } from './workspace-access.service'
import { WorkspaceAccessRepository } from './workspace-access.repository'

@Global()
@Module({
  providers: [WorkspaceAccessService, WorkspaceAccessRepository],
  exports: [WorkspaceAccessService],
})
export class WorkspaceAccessModule {}
