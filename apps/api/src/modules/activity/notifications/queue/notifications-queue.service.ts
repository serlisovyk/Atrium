import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { warnOnQueueError } from '@common/queue'
import { toNotifyJobId } from '../notifications.utils'
import { NOTIFY_QUEUE } from '../notifications.constants'
import type { NotifyJobData, NotifyJobName } from '../notifications.types'

@Injectable()
export class NotificationsQueueService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsQueueService.name)

  constructor(@InjectQueue(NOTIFY_QUEUE) private readonly queue: Queue) {}

  onModuleInit(): void {
    warnOnQueueError(this.queue, this.logger)
  }

  enqueue<Name extends NotifyJobName>(
    name: Name,
    data: NotifyJobData[Name],
    idParts: readonly (string | number)[],
  ): void {
    const jobId = toNotifyJobId(name, idParts)

    void this.queue.add(name, data, { jobId }).catch((error: unknown) => {
      this.logger.warn(`Could not queue ${jobId}: ${String(error)}`)
    })
  }
}
