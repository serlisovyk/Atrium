import { Injectable, Logger } from '@nestjs/common'
import { NotificationRemindersService } from '@modules/activity/notifications/reminders'
import { PasswordResetService } from '@modules/identity/password-reset'
import { SessionsService } from '@modules/identity/sessions'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskPurgeService } from '@modules/tracker/tasks/purge'
import { InvitesService } from '@modules/workspaces/invites'
import {
  formatAbandonedUploads,
  formatCleanupReport,
  formatDeadlineReminders,
  formatOrphanedFiles,
  formatPurgedTasks,
  formatStoppedTimers,
} from './maintenance.utils'
import type {
  CleanupReport,
  DeadlineReminderReport,
  MaintenanceReport,
} from './maintenance.types'

@Injectable()
export class MaintenanceService {
  private readonly logger = new Logger(MaintenanceService.name)

  constructor(
    private readonly sessionsService: SessionsService,
    private readonly invitesService: InvitesService,
    private readonly passwordResetService: PasswordResetService,
    private readonly taskTimersService: TaskTimersService,
    private readonly taskPurgeService: TaskPurgeService,
    private readonly notificationRemindersService: NotificationRemindersService,
    private readonly fileCleanupService: FileCleanupService,
  ) {}

  async cleanupExpired(): Promise<CleanupReport> {
    const refreshTokens = await this.sessionsService.removeExpired()

    const invites = await this.invitesService.removeExpired()

    const passwordResetLinks = await this.passwordResetService.removeExpired()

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

    await this.fileCleanupService.removeDetached()

    return count
  }

  async removeAbandonedUploads(): Promise<number> {
    const count = await this.fileCleanupService.removeAbandoned(new Date())

    this.logger.log(formatAbandonedUploads(count))

    return count
  }

  async removeOrphanedFiles(): Promise<number> {
    const count = await this.fileCleanupService.removeOrphaned(new Date())

    this.logger.log(formatOrphanedFiles(count))

    return count
  }

  async remindDeadlines(): Promise<DeadlineReminderReport> {
    const now = new Date()

    const dueSoon = await this.notificationRemindersService.remindDueSoon(now)

    const overdue = await this.notificationRemindersService.remindOverdue(now)

    const report = { dueSoon, overdue }

    this.logger.log(formatDeadlineReminders(report))

    return report
  }

  async runAll(): Promise<MaintenanceReport> {
    const cleanup = await this.cleanupExpired()

    const stoppedTimers = await this.stopForgottenTimers()

    const purgedTasks = await this.purgeTrash()

    const abandonedUploads = await this.removeAbandonedUploads()

    const orphanedFiles = await this.removeOrphanedFiles()

    const deadlineReminders = await this.remindDeadlines()

    return {
      cleanup,
      stoppedTimers,
      purgedTasks,
      abandonedUploads,
      orphanedFiles,
      deadlineReminders,
    }
  }
}
