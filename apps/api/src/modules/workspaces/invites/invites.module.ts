import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/platform/audit'
import { MembersModule } from '@modules/workspaces/members'
import { InvitesController } from './invites.controller'
import { InvitesService } from './invites.service'
import { InvitesRepository } from './invites.repository'
import { InviteLinkController, InviteLinkService } from './invite-link'

@Module({
  imports: [AuditModule, MembersModule],
  controllers: [InvitesController, InviteLinkController],
  providers: [InvitesService, InviteLinkService, InvitesRepository],
  exports: [InvitesService],
})
export class InvitesModule {}
