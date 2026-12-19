import { Module } from '@nestjs/common'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { SavedController } from './saved.controller'
import { SavedService } from './saved.service'
import { SavedRepository } from './saved.repository'
import { MemberSavedListener } from './listeners/member.listener'
import { ProjectGuestSavedListener } from './listeners/project-guest.listener'

@Module({
  imports: [ProjectAccessModule],
  controllers: [SavedController],
  providers: [
    SavedRepository,
    SavedService,
    MemberSavedListener,
    ProjectGuestSavedListener,
  ],
  exports: [SavedService],
})
export class SavedModule {}
