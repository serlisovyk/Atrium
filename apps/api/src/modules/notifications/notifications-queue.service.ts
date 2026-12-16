import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { warnOnQueueError } from '@common/queue'
import { toNotifyJobId } from './notifications.utils'
import {
  IDLE_POLL_MS,
  IDLE_TIMEOUT_MS,
  NOTIFY_QUEUE,
  QUEUE_NOT_EMPTY_MESSAGE,
} from './notifications.constants'
import type { NotifyJobData, NotifyJobName } from './notifications.types'

@Injectable()
export class NotificationsQueueService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsQueueService.name)

  private readonly pending = new Set<Promise<unknown>>()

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

    const adding = this.queue.add(name, data, { jobId }).catch((error: unknown) => {
      this.logger.warn(`Could not queue ${jobId}: ${String(error)}`)
    })

    this.pending.add(adding)

    void adding.finally(() => this.pending.delete(adding))
  }

  async whenIdle(timeoutMs = IDLE_TIMEOUT_MS): Promise<void> {
    const deadline = Date.now() + timeoutMs

    await Promise.all([...this.pending])

    while (await this.isBusy()) {
      if (Date.now() > deadline) throw new Error(QUEUE_NOT_EMPTY_MESSAGE)

      await new Promise((resolve) => setTimeout(resolve, IDLE_POLL_MS))
    }
  }

  private async isBusy(): Promise<boolean> {
    const counts = await this.queue.getJobCounts('waiting', 'active', 'delayed')

    return Object.values(counts).some((count) => count > 0)
  }
}
