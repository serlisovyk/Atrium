import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/platform/audit'
import { MembersModule } from '@modules/workspaces/members'
import { InviteLinkController } from './invite-link.controller'
import { InvitesController } from './invites.controller'
import { InviteLinkService } from './invite-link.service'
import { InvitesService } from './invites.service'
import { InvitesRepository } from './invites.repository'

@Module({
  imports: [AuditModule, MembersModule],
  controllers: [InvitesController, InviteLinkController],
  providers: [InvitesService, InviteLinkService, InvitesRepository],
  exports: [InvitesService],
})
export class InvitesModule {}
