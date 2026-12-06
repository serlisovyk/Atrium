import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { InviteLinkController } from './invite-link.controller'
import { InviteLinkService } from './invite-link.service'
import { InvitesController } from './invites.controller'
import { InvitesService } from './invites.service'

@Module({
  imports: [AuditModule],
  controllers: [InvitesController, InviteLinkController],
  providers: [InvitesService, InviteLinkService],
})
export class InvitesModule {}
