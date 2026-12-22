import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import type { JobResult } from '@atrium/shared'
import { logFailedJob, logWorkerError, type JobAttempt } from '@common/queue'
import { FileCleanupService } from '../cleanup'
import {
  toDetachedRemovalResult,
  toFileRemovalResult,
  toReleasedRemovalResult,
} from './file-removal.utils'
import {
  DETACHED_FILES_REMOVAL_JOB,
  FILE_REMOVAL_JOB,
  FILE_REMOVAL_QUEUE,
  RELEASED_FILE_REMOVAL_JOB,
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
    const { name, data } = job

    if (name === FILE_REMOVAL_JOB && 'workspaceId' in data) {
      return this.removeOfWorkspace(data.workspaceId)
    }

    if (name === RELEASED_FILE_REMOVAL_JOB && 'fileId' in data) {
      return this.removeReleased(data.fileId)
    }

    if (name === DETACHED_FILES_REMOVAL_JOB) return this.removeDetached()

    return Promise.reject(new Error(`${UNKNOWN_FILE_REMOVAL_JOB_MESSAGE}: ${name}`))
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

  private async removeDetached(): Promise<JobResult> {
    const count = await this.fileCleanupService.removeDetached()

    return toDetachedRemovalResult(count)
  }

  private async removeReleased(fileId: string): Promise<JobResult> {
    const count = await this.fileCleanupService.removeReleased(fileId)

    return toReleasedRemovalResult(count)
  }
}
