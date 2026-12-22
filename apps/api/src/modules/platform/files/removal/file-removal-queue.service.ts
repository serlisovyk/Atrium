import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { warnOnQueueError } from '@common/queue'
import {
  FILE_REMOVAL_JOB,
  FILE_REMOVAL_QUEUE,
  RELEASED_FILE_REMOVAL_JOB,
} from './file-removal.constants'
import type {
  FileRemovalJobData,
  ReleasedFileRemovalJobData,
} from './file-removal.types'

@Injectable()
export class FileRemovalQueueService implements OnModuleInit {
  private readonly logger = new Logger(FileRemovalQueueService.name)

  constructor(@InjectQueue(FILE_REMOVAL_QUEUE) private readonly queue: Queue) {}

  onModuleInit(): void {
    warnOnQueueError(this.queue, this.logger)
  }

  enqueueWorkspace(workspaceId: string): void {
    this.enqueue(FILE_REMOVAL_JOB, { workspaceId }, workspaceId)
  }

  enqueueReleased(fileId: string): void {
    this.enqueue(RELEASED_FILE_REMOVAL_JOB, { fileId }, fileId)
  }

  private enqueue(
    name: string,
    data: FileRemovalJobData | ReleasedFileRemovalJobData,
    id: string,
  ): void {
    const jobId = `${name}-${id}`

    void this.queue.add(name, data, { jobId }).catch((error: unknown) => {
      this.logger.warn(`Could not queue ${jobId}: ${String(error)}`)
    })
  }
}
