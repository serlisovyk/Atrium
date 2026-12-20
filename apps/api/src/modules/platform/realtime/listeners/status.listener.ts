import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type StatusCreatedPayload,
  type StatusDeletedPayload,
  type StatusMovedPayload,
  type StatusUpdatedPayload,
} from '@modules/tracker/statuses'
import { OnBusEvent } from '@common/events'
import { STATUS_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class StatusListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(STATUS_BUS_EVENT.CREATED)
  onCreated(event: StatusCreatedPayload): void {
    const { projectId, status } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_CREATED, {
      projectId,
      status,
    })
  }

  @OnBusEvent(STATUS_BUS_EVENT.UPDATED)
  onUpdated(event: StatusUpdatedPayload): void {
    const { projectId, status } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_UPDATED, {
      projectId,
      status,
    })

    if (event.isCategoryChanged) this.realtimeService.publishResync(projectId)
  }

  @OnBusEvent(STATUS_BUS_EVENT.MOVED)
  onMoved(event: StatusMovedPayload): void {
    const { projectId, status, afterId } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_MOVED, {
      projectId,
      status,
      afterId,
    })
  }

  @OnBusEvent(STATUS_BUS_EVENT.DELETED)
  onDeleted(event: StatusDeletedPayload): void {
    const { projectId, statusId, moveTo } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.STATUS_DELETED, {
      projectId,
      statusId,
      moveTo,
    })

    if (event.movedCount > 0) this.realtimeService.publishResync(projectId)
  }
}
