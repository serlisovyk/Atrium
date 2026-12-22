import { Injectable } from '@nestjs/common'
import { OnBusEvent } from '@common/events'
import { PROJECT_BUS_EVENT, TASK_BUS_EVENT } from '@shared/constants'
import { FileRemovalQueueService } from '../file-removal-queue.service'

@Injectable()
export class DeletedAttachmentsListener {
  constructor(private readonly queueService: FileRemovalQueueService) {}

  @OnBusEvent(TASK_BUS_EVENT.PURGED)
  onTasksPurged(): void {
    this.queueService.enqueueDetached()
  }

  @OnBusEvent(PROJECT_BUS_EVENT.DELETED)
  onProjectDeleted(): void {
    this.queueService.enqueueDetached()
  }
}
