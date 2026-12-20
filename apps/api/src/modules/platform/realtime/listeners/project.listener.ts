import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type ProjectChangedPayload,
  type ProjectDeletedPayload,
} from '@modules/tracker/projects'
import { OnBusEvent } from '@common/events'
import { PROJECT_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class ProjectListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(PROJECT_BUS_EVENT.CREATED)
  onCreated(event: ProjectChangedPayload): void {
    const { workspaceId, project } = event

    this.realtimeService.publishToWorkspace(
      workspaceId,
      SOCKET_EVENT.PROJECT_CREATED,
      { project },
    )
  }

  @OnBusEvent(PROJECT_BUS_EVENT.UPDATED)
  onUpdated(event: ProjectChangedPayload): void {
    const { workspaceId, project } = event

    this.realtimeService.publishToWorkspace(
      workspaceId,
      SOCKET_EVENT.PROJECT_UPDATED,
      { project },
    )
  }

  @OnBusEvent(PROJECT_BUS_EVENT.ARCHIVED)
  onArchived(event: ProjectChangedPayload): void {
    const { workspaceId, project } = event

    this.realtimeService.publishToWorkspace(
      workspaceId,
      SOCKET_EVENT.PROJECT_ARCHIVED,
      { project },
    )
  }

  @OnBusEvent(PROJECT_BUS_EVENT.RESTORED)
  onRestored(event: ProjectChangedPayload): void {
    const { workspaceId, project } = event

    this.realtimeService.publishToWorkspace(
      workspaceId,
      SOCKET_EVENT.PROJECT_RESTORED,
      { project },
    )
  }

  @OnBusEvent(PROJECT_BUS_EVENT.DELETED)
  onDeleted(event: ProjectDeletedPayload): void {
    const { workspaceId, projectId, userIds } = event

    this.realtimeService.publishToWorkspace(
      workspaceId,
      SOCKET_EVENT.PROJECT_DELETED,
      { projectId },
    )

    this.realtimeService.revokeProjectAccess(userIds, workspaceId, projectId)
  }
}
