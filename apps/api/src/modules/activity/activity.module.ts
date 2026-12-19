import { Module } from '@nestjs/common'
import { NotificationsModule } from '@modules/activity/notifications'
import { SavedModule } from '@modules/activity/saved'

@Module({
  imports: [NotificationsModule, SavedModule],
})
export class ActivityModule {}
