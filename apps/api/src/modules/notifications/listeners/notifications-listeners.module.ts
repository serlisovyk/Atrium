import { Module } from '@nestjs/common'
import { NotificationsQueueModule } from '../notifications-queue.module'
import { NotificationsModule } from '../notifications.module'
import { InviteNotificationsListener } from './invite.listener'
import { MemberNotificationsListener } from './member.listener'
import { ProjectGuestNotificationsListener } from './project-guest.listener'
import { TaskCommentNotificationsListener } from './task-comment.listener'
import { TaskNotificationsListener } from './task.listener'

@Module({
  imports: [NotificationsModule, NotificationsQueueModule],
  providers: [
    MemberNotificationsListener,
    ProjectGuestNotificationsListener,
    TaskNotificationsListener,
    TaskCommentNotificationsListener,
    InviteNotificationsListener,
  ],
})
export class NotificationsListenersModule {}
