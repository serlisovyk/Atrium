import { Module } from '@nestjs/common'
import { NotificationRemindersModule } from '@modules/activity/notifications/reminders'
import { PasswordResetModule } from '@modules/identity/password-reset'
import { SessionsModule } from '@modules/identity/sessions'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TaskPurgeModule } from '@modules/tracker/tasks/purge'
import { InvitesModule } from '@modules/workspaces/invites'
import { MaintenanceService } from './maintenance.service'

@Module({
  imports: [
    SessionsModule,
    InvitesModule,
    PasswordResetModule,
    TaskTimersModule,
    TaskPurgeModule,
    NotificationRemindersModule,
  ],
  providers: [MaintenanceService],
  exports: [MaintenanceService],
})
export class MaintenanceTasksModule {}
