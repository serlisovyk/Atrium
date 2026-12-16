import { Module } from '@nestjs/common'
import { SavedModule } from '../saved.module'
import { MemberSavedListener } from './member.listener'
import { ProjectGuestSavedListener } from './project-guest.listener'

@Module({
  imports: [SavedModule],
  providers: [MemberSavedListener, ProjectGuestSavedListener],
})
export class SavedListenersModule {}
