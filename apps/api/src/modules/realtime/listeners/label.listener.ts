import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  LABEL_BUS_EVENT,
  type LabelChangedPayload,
  type LabelDeletedPayload,
} from '@modules/tracker/labels'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class LabelListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnEvent(LABEL_BUS_EVENT.CREATED)
  onCreated(event: LabelChangedPayload): void {
    const { projectId, label } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_CREATED, {
      projectId,
      label,
    })
  }

  @OnEvent(LABEL_BUS_EVENT.UPDATED)
  onUpdated(event: LabelChangedPayload): void {
    const { projectId, label } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_UPDATED, {
      projectId,
      label,
    })
  }

  @OnEvent(LABEL_BUS_EVENT.DELETED)
  onDeleted(event: LabelDeletedPayload): void {
    const { projectId, labelId } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_DELETED, {
      projectId,
      labelId,
    })

    if (event.taskCount > 0) this.realtimeService.publishResync(projectId)
  }
}
