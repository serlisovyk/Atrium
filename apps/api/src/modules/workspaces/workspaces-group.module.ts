import { Module } from '@nestjs/common'
import { WorkspaceAccessModule } from '@modules/workspaces/access'
import { InvitesModule } from '@modules/workspaces/invites'
import { MembersModule } from '@modules/workspaces/members'
import { WorkspacesModule } from '@modules/workspaces/workspaces'

@Module({
  imports: [WorkspaceAccessModule, WorkspacesModule, MembersModule, InvitesModule],
})
export class WorkspacesGroupModule {}
