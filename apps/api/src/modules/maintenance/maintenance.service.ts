import { Injectable, Logger } from '@nestjs/common'
import { PasswordResetService } from '@modules/identity/password-reset'
import { SessionsService } from '@modules/identity/sessions'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskPurgeService } from '@modules/tracker/tasks/purge'
import { InvitesService } from '@modules/workspaces/invites'
import {
  formatCleanupReport,
  formatPurgedTasks,
  formatStoppedTimers,
} from './maintenance.utils'
import type { CleanupReport, MaintenanceReport } from './maintenance.types'

@Injectable()
export class MaintenanceService {
  private readonly logger = new Logger(MaintenanceService.name)

  constructor(
    private readonly sessionsService: SessionsService,
    private readonly invitesService: InvitesService,
    private readonly passwordResetService: PasswordResetService,
    private readonly taskTimersService: TaskTimersService,
    private readonly taskPurgeService: TaskPurgeService,
  ) {}

  async cleanupExpired(): Promise<CleanupReport> {
    const refreshTokens = await this.sessionsService.deleteExpired()

    const invites = await this.invitesService.deleteExpired()

    const passwordResetLinks = await this.passwordResetService.deleteExpired()

    const report = { refreshTokens, invites, passwordResetLinks }

    this.logger.log(formatCleanupReport(report))

    return report
  }

  async stopForgottenTimers(): Promise<number> {
    const count = await this.taskTimersService.stopForgotten()

    this.logger.log(formatStoppedTimers(count))

    return count
  }

  async purgeTrash(): Promise<number> {
    const count = await this.taskPurgeService.purgeExpired()

    this.logger.log(formatPurgedTasks(count))

    return count
  }

  async runAll(): Promise<MaintenanceReport> {
    const cleanup = await this.cleanupExpired()

    const stoppedTimers = await this.stopForgottenTimers()

    const purgedTasks = await this.purgeTrash()

    return { cleanup, stoppedTimers, purgedTasks }
  }
}
