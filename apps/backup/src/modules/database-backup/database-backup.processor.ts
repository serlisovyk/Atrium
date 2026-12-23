import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import { BACKUP_JOB, BACKUP_QUEUE, type JobResult } from '@atrium/shared'
import { logFailedJob, logWorkerError, type JobAttempt } from '@common/queue'
import { DatabaseBackupService } from './database-backup.service'
import { toDumpResult } from './database-backup.utils'
import {
  DUMPS_AT_ONCE,
  MAX_STALLED_RUNS,
  UNKNOWN_BACKUP_JOB_MESSAGE,
} from './database-backup.constants'
import type { BackupJob } from './database-backup.types'

@Processor(BACKUP_QUEUE, {
  concurrency: DUMPS_AT_ONCE,
  maxStalledCount: MAX_STALLED_RUNS,
})
export class DatabaseBackupProcessor extends WorkerHost {
  private readonly logger = new Logger(DatabaseBackupProcessor.name)

  constructor(private readonly databaseBackupService: DatabaseBackupService) {
    super()
  }

  process(job: BackupJob): Promise<JobResult> {
    switch (job.name) {
      case BACKUP_JOB.DB_BACKUP:
        return this.runDatabaseBackup()
      default:
        return Promise.reject(
          new Error(`${UNKNOWN_BACKUP_JOB_MESSAGE}: ${job.name}`),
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

  private async runDatabaseBackup(): Promise<JobResult> {
    const report = await this.databaseBackupService.dumpDatabase()

    return toDumpResult(report)
  }
}
