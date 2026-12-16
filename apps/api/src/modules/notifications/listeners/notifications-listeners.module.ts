import { Module } from '@nestjs/common'
import { NotificationsModule } from '../notifications.module'
import { MemberNotificationsListener } from './member.listener'
import { ProjectGuestNotificationsListener } from './project-guest.listener'

@Module({
  imports: [NotificationsModule],
  providers: [MemberNotificationsListener, ProjectGuestNotificationsListener],
})
export class NotificationsListenersModule {}
