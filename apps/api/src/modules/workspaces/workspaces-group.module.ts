import { Module } from '@nestjs/common'
import { InvitesModule } from '@modules/workspaces/invites'
import { MembersModule } from '@modules/workspaces/members'
import { WorkspacesModule } from '@modules/workspaces/workspaces'

@Module({
  imports: [WorkspacesModule, MembersModule, InvitesModule],
})
export class WorkspacesGroupModule {}
