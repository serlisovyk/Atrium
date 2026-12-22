import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/platform/audit'
import { AvatarUrlsModule } from '@modules/platform/files/avatars'
import { MembersModule } from '@modules/workspaces/members'
import { InvitesController } from './invites.controller'
import { InvitesMcp } from './invites.mcp'
import { InvitesService } from './invites.service'
import { InvitesRepository } from './invites.repository'
import { InviteLinkController, InviteLinkService } from './invite-link'

@Module({
  imports: [AuditModule, AvatarUrlsModule, MembersModule],
  controllers: [InvitesController, InviteLinkController],
  providers: [InvitesService, InviteLinkService, InvitesRepository, InvitesMcp],
  exports: [InvitesService],
})
export class InvitesModule {}
