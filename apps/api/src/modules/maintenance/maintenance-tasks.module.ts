import { Module } from '@nestjs/common'
import { PasswordResetModule } from '@modules/identity/password-reset'
import { SessionsModule } from '@modules/identity/sessions'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { InvitesModule } from '@modules/workspaces/invites'
import { MaintenanceService } from './maintenance.service'

@Module({
  imports: [SessionsModule, InvitesModule, PasswordResetModule, TaskTimersModule],
  providers: [MaintenanceService],
  exports: [MaintenanceService],
})
export class MaintenanceTasksModule {}
