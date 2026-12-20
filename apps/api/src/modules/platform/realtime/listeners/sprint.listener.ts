import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type SprintCreatedPayload,
  type SprintDeletedPayload,
  type SprintUpdatedPayload,
} from '@modules/tracker/sprints'
import { OnBusEvent } from '@common/events'
import { SPRINT_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class SprintListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(SPRINT_BUS_EVENT.CREATED)
  onCreated(event: SprintCreatedPayload): void {
    const { projectId, sprint } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.SPRINT_CREATED, {
      projectId,
      sprint,
    })
  }

  @OnBusEvent(SPRINT_BUS_EVENT.UPDATED)
  onUpdated(event: SprintUpdatedPayload): void {
    const { projectId, sprint } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.SPRINT_UPDATED, {
      projectId,
      sprint,
    })

    if (event.movedCount > 0) this.realtimeService.publishResync(projectId)
  }

  @OnBusEvent(SPRINT_BUS_EVENT.DELETED)
  onDeleted(event: SprintDeletedPayload): void {
    const { projectId, sprintId } = event

    this.realtimeService.publishToProject(projectId, SOCKET_EVENT.SPRINT_DELETED, {
      projectId,
      sprintId,
    })

    if (event.movedCount > 0) this.realtimeService.publishResync(projectId)
  }
}
