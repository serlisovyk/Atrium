import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type LabelChangedPayload,
  type LabelDeletedPayload,
} from '@modules/tracker/labels'
import { OnBusEvent } from '@common/events'
import { LABEL_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class LabelListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(LABEL_BUS_EVENT.CREATED)
  onCreated(event: LabelChangedPayload): void {
    const { projectId, label } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_CREATED, {
      projectId,
      label,
    })
  }

  @OnBusEvent(LABEL_BUS_EVENT.UPDATED)
  onUpdated(event: LabelChangedPayload): void {
    const { projectId, label } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_UPDATED, {
      projectId,
      label,
    })
  }

  @OnBusEvent(LABEL_BUS_EVENT.DELETED)
  onDeleted(event: LabelDeletedPayload): void {
    const { projectId, labelId } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.LABEL_DELETED, {
      projectId,
      labelId,
    })

    if (event.taskCount > 0) this.realtimeService.publishResync(projectId)
  }
}
