import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import type { JobResult } from '@atrium/shared'
import { logFailedJob, logWorkerError, type JobAttempt } from '@common/queue'
import { MaintenanceService } from './maintenance.service'
import {
  toCleanupResult,
  toPurgedTasksResult,
  toStoppedTimersResult,
} from './maintenance.utils'
import { MAINTENANCE_JOB, MAINTENANCE_QUEUE } from './maintenance.constants'
import type { JobName } from './maintenance.types'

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
    logFailedJob(this.logger, job, error)
  }

  @OnWorkerEvent('error')
  onError(error: Error): void {
    logWorkerError(this.logger, error)
  }
}
