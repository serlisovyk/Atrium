import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import type { JobResult } from '@atrium/shared'
import { logFailedJob, logWorkerError, type JobAttempt } from '@common/queue'
import { MaintenanceService } from './maintenance.service'
import {
  toAbandonedUploadsResult,
  toCleanupResult,
  toDeadlineRemindersResult,
  toOrphanedFilesResult,
  toPurgedTasksResult,
  toStoppedTimersResult,
} from './maintenance.utils'
import {
  MAINTENANCE_JOB,
  MAINTENANCE_QUEUE,
  UNKNOWN_MAINTENANCE_JOB_MESSAGE,
} from './maintenance.constants'
import type { MaintenanceJob } from './maintenance.types'

@Processor(MAINTENANCE_QUEUE)
export class MaintenanceProcessor extends WorkerHost {
  private readonly logger = new Logger(MaintenanceProcessor.name)

  constructor(private readonly maintenanceService: MaintenanceService) {
    super()
  }

  process(job: MaintenanceJob): Promise<JobResult> {
    switch (job.name) {
      case MAINTENANCE_JOB.CLEANUP_EXPIRED:
        return this.runCleanup()
      case MAINTENANCE_JOB.STOP_FORGOTTEN_TIMERS:
        return this.runForgottenTimersStop()
      case MAINTENANCE_JOB.TRASH_PURGE:
        return this.runTrashPurge()
      case MAINTENANCE_JOB.DEADLINE_REMINDERS:
        return this.runDeadlineReminders()
      case MAINTENANCE_JOB.REMOVE_ABANDONED_UPLOADS:
        return this.runAbandonedUploadsRemoval()
      case MAINTENANCE_JOB.REMOVE_ORPHANED_FILES:
        return this.runOrphanedFilesRemoval()
      default:
        return Promise.reject(
          new Error(`${UNKNOWN_MAINTENANCE_JOB_MESSAGE}: ${job.name}`),
        )
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: JobAttempt | undefined, error: Error): void {
    logFailedJob(this.logger, job, error)
  }

  @OnWorkerEvent('error')
  onError(error: Error): void {
    logWorkerError(this.logger, error)
  }

  private async runCleanup(): Promise<JobResult> {
    const report = await this.maintenanceService.cleanupExpired()

    return toCleanupResult(report)
  }

  private async runForgottenTimersStop(): Promise<JobResult> {
    const count = await this.maintenanceService.stopForgottenTimers()

    return toStoppedTimersResult(count)
  }

  private async runTrashPurge(): Promise<JobResult> {
    const count = await this.maintenanceService.purgeTrash()

    return toPurgedTasksResult(count)
  }

  private async runAbandonedUploadsRemoval(): Promise<JobResult> {
    const count = await this.maintenanceService.removeAbandonedUploads()

    return toAbandonedUploadsResult(count)
  }

  private async runOrphanedFilesRemoval(): Promise<JobResult> {
    const count = await this.maintenanceService.removeOrphanedFiles()

    return toOrphanedFilesResult(count)
  }

  private async runDeadlineReminders(): Promise<JobResult> {
    const report = await this.maintenanceService.remindDeadlines()

    return toDeadlineRemindersResult(report)
  }
}
