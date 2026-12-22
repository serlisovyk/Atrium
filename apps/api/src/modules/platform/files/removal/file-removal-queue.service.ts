import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { warnOnQueueError } from '@common/queue'
import { FILE_REMOVAL_JOB, FILE_REMOVAL_QUEUE } from './file-removal.constants'
import type { FileRemovalJobData } from './file-removal.types'

@Injectable()
export class FileRemovalQueueService implements OnModuleInit {
  private readonly logger = new Logger(FileRemovalQueueService.name)

  constructor(@InjectQueue(FILE_REMOVAL_QUEUE) private readonly queue: Queue) {}

  onModuleInit(): void {
    warnOnQueueError(this.queue, this.logger)
  }

  enqueueWorkspace(workspaceId: string): void {
    const data: FileRemovalJobData = { workspaceId }

    const jobId = `${FILE_REMOVAL_JOB}-${workspaceId}`

    void this.queue
      .add(FILE_REMOVAL_JOB, data, { jobId })
      .catch((error: unknown) => {
        this.logger.warn(`Could not queue ${jobId}: ${String(error)}`)
      })
  }
}
