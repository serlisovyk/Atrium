import { Module } from '@nestjs/common'
import { TaskRemindersModule } from '@modules/tracker/tasks/reminders'
import { NotificationsCoreModule } from '../notifications-core.module'
import { NotificationPreferencesModule } from '../preferences'
import { NotificationRemindersService } from './notification-reminders.service'

@Module({
  imports: [
    NotificationsCoreModule,
    NotificationPreferencesModule,
    TaskRemindersModule,
  ],
  providers: [NotificationRemindersService],
  exports: [NotificationRemindersService],
})
export class NotificationRemindersModule {}
