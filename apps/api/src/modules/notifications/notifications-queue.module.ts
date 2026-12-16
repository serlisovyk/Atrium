import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { TasksModule } from '@modules/tracker/tasks'
import { NotificationsModule } from './notifications.module'
import { NotificationsDispatchService } from './notifications-dispatch.service'
import { NotificationsQueueService } from './notifications-queue.service'
import { NOTIFY_QUEUE } from './notifications.constants'
import { NotificationsProcessor } from './notifications.processor'

@Module({
  imports: [
    BullModule.registerQueue({ name: NOTIFY_QUEUE }),
    NotificationsModule,
    TasksModule,
  ],
  providers: [
    NotificationsQueueService,
    NotificationsDispatchService,
    NotificationsProcessor,
  ],
  exports: [NotificationsQueueService],
})
export class NotificationsQueueModule {}
