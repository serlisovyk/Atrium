import { Module } from '@nestjs/common'
import { NotificationsService } from './notifications.service'
import { NotificationsRepository } from './notifications.repository'

@Module({
  providers: [NotificationsRepository, NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsCoreModule {}
