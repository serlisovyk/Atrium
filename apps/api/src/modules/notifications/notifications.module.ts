import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskWatchersModule } from '@modules/tracker/tasks/watchers'
import { NotificationsController } from './notifications.controller'
import { NotificationsDispatchService } from './notifications-dispatch.service'
import { NotificationsQueueService } from './notifications-queue.service'
import { NotificationsService } from './notifications.service'
import { NotificationsRepository } from './notifications.repository'
import { NOTIFY_QUEUE } from './notifications.constants'
import { InviteNotificationsListener } from './listeners/invite.listener'
import { MemberNotificationsListener } from './listeners/member.listener'
import { ProjectGuestNotificationsListener } from './listeners/project-guest.listener'
import { TaskCommentNotificationsListener } from './listeners/task-comment.listener'
import { TaskNotificationsListener } from './listeners/task.listener'
import { NotificationsProcessor } from './notifications.processor'

@Module({
  imports: [
    BullModule.registerQueue({ name: NOTIFY_QUEUE }),
    TasksModule,
    TaskWatchersModule,
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsRepository,
    NotificationsService,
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
