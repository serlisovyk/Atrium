import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type TaskAttachmentAddedPayload,
  type TaskAttachmentRemovedPayload,
} from '@modules/tracker/tasks/attachments'
import { OnBusEvent } from '@common/events'
import { TASK_ATTACHMENT_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class TaskAttachmentListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(TASK_ATTACHMENT_BUS_EVENT.ADDED)
  onAdded(event: TaskAttachmentAddedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.ATTACHMENT_ADDED,
      event,
    )
  }

  @OnBusEvent(TASK_ATTACHMENT_BUS_EVENT.REMOVED)
  onRemoved(event: TaskAttachmentRemovedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.ATTACHMENT_REMOVED,
      event,
    )
  }
}
