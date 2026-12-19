import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import type { JobResult } from '@atrium/shared'
import { toErrorReason } from '@shared/utils'
import { MaintenanceService } from './maintenance.service'
import {
  toCleanupResult,
  toPurgedTasksResult,
  toStoppedTimersResult,
} from './maintenance.utils'
import { MAINTENANCE_JOB, MAINTENANCE_QUEUE } from './maintenance.constants'
import type { JobAttempt, JobName } from './maintenance.types'

@Processor(MAINTENANCE_QUEUE)
export class MaintenanceProcessor extends WorkerHost {
  private readonly logger = new Logger(MaintenanceProcessor.name)

  constructor(private readonly maintenanceService: MaintenanceService) {
    super()
  }

  process(job: JobName): Promise<JobResult> {
    switch (job.name) {
      case MAINTENANCE_JOB.CLEANUP_EXPIRED:
        return this.maintenanceService.cleanupExpired().then(toCleanupResult)
      case MAINTENANCE_JOB.STOP_FORGOTTEN_TIMERS:
        return this.maintenanceService
          .stopForgottenTimers()
          .then(toStoppedTimersResult)
      case MAINTENANCE_JOB.TRASH_PURGE:
        return this.maintenanceService.purgeTrash().then(toPurgedTasksResult)
      default:
        return Promise.reject(new Error(`Unknown maintenance job: ${job.name}`))
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: JobAttempt | undefined, error: Error): void {
    if (!job) {
      this.logger.error(`A job failed: ${error.message}`)

      return
    }

    const { name, id, attemptsMade, opts } = job

    this.logger.error(
      `Job ${name} (${id}) failed on attempt ${attemptsMade} of ${opts.attempts}: ${error.message}`,
    )
  }

  @OnWorkerEvent('error')
  onError(error: Error): void {
    this.logger.warn(`Queue worker error: ${toErrorReason(error)}`)
  }
}
