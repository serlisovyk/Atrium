import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskWatchersModule } from '@modules/tracker/tasks/watchers'
import { NotificationsCoreModule } from './notifications-core.module'
import { NotificationsController } from './notifications.controller'
import { NOTIFY_QUEUE } from './notifications.constants'
import { InviteNotificationsListener } from './listeners/invite.listener'
import { MemberNotificationsListener } from './listeners/member.listener'
import { ProjectGuestNotificationsListener } from './listeners/project-guest.listener'
import { TaskCommentNotificationsListener } from './listeners/task-comment.listener'
import { TaskNotificationsListener } from './listeners/task.listener'
import { NotificationPreferencesModule } from './preferences'
import {
  NotificationsDispatchService,
  NotificationsProcessor,
  NotificationsQueueService,
} from './queue'

@Module({
  imports: [
    BullModule.registerQueue({ name: NOTIFY_QUEUE }),
    TasksModule,
    TaskWatchersModule,
    NotificationPreferencesModule,
    NotificationsCoreModule,
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsQueueService,
    NotificationsDispatchService,
    NotificationsProcessor,
    MemberNotificationsListener,
    ProjectGuestNotificationsListener,
    TaskNotificationsListener,
    TaskCommentNotificationsListener,
    InviteNotificationsListener,
  ],
})
export class NotificationsModule {}
