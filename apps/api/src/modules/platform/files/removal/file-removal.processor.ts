import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import type { JobResult } from '@atrium/shared'
import { logFailedJob, logWorkerError, type JobAttempt } from '@common/queue'
import { FileCleanupService } from '../cleanup'
import { toFileRemovalResult } from './file-removal.utils'
import {
  FILE_REMOVAL_JOB,
  FILE_REMOVAL_QUEUE,
  UNKNOWN_FILE_REMOVAL_JOB_MESSAGE,
} from './file-removal.constants'
import type { FileRemovalJob } from './file-removal.types'

@Processor(FILE_REMOVAL_QUEUE)
export class FileRemovalProcessor extends WorkerHost {
  private readonly logger = new Logger(FileRemovalProcessor.name)

  constructor(private readonly fileCleanupService: FileCleanupService) {
    super()
  }

  process(job: FileRemovalJob): Promise<JobResult> {
    if (job.name !== FILE_REMOVAL_JOB) {
      return Promise.reject(
        new Error(`${UNKNOWN_FILE_REMOVAL_JOB_MESSAGE}: ${job.name}`),
      )
    }

    return this.removeOfWorkspace(job.data.workspaceId)
  }

  @OnWorkerEvent('failed')
  onFailed(job: JobAttempt | undefined, error: Error): void {
    logFailedJob(this.logger, job, error)
  }

  @OnWorkerEvent('error')
  onError(error: Error): void {
    logWorkerError(this.logger, error)
  }

  private async removeOfWorkspace(workspaceId: string): Promise<JobResult> {
    const count = await this.fileCleanupService.removeOfWorkspace(
      workspaceId,
      new Date(),
    )

    return toFileRemovalResult(count)
  }
}
