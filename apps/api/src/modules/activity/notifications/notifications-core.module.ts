import { Module } from '@nestjs/common'
import { AvatarUrlsModule } from '@modules/platform/files/avatars'
import { NotificationsService } from './notifications.service'
import { NotificationsRepository } from './notifications.repository'

@Module({
  imports: [AvatarUrlsModule],
  providers: [NotificationsRepository, NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsCoreModule {}
