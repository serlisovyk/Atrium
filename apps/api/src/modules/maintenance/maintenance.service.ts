import { Injectable, Logger } from '@nestjs/common'
import { PasswordResetService } from '@modules/identity/password-reset'
import { SessionsService } from '@modules/identity/sessions'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { InvitesService } from '@modules/workspaces/invites'
import { formatCleanupReport, formatStoppedTimers } from './maintenance.utils'
import type { CleanupReport, MaintenanceReport } from './maintenance.types'

@Injectable()
export class MaintenanceService {
  private readonly logger = new Logger(MaintenanceService.name)

  constructor(
    private readonly sessionsService: SessionsService,
    private readonly invitesService: InvitesService,
    private readonly passwordResetService: PasswordResetService,
    private readonly taskTimersService: TaskTimersService,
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

  async runAll(): Promise<MaintenanceReport> {
    const cleanup = await this.cleanupExpired()

    const stoppedTimers = await this.stopForgottenTimers()

    return { cleanup, stoppedTimers }
  }
}
