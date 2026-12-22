import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type WorkspaceDeletedPayload,
  type WorkspaceUpdatedPayload,
} from '@modules/workspaces/workspaces'
import { OnBusEvent } from '@common/events'
import { WORKSPACE_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class WorkspaceListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(WORKSPACE_BUS_EVENT.UPDATED)
  onUpdated(event: WorkspaceUpdatedPayload): void {
    const { workspaceId, workspace } = event

    this.realtimeService.publishToWorkspace(
      workspaceId,
      SOCKET_EVENT.WORKSPACE_UPDATED,
      { workspace },
    )
  }

  @OnBusEvent(WORKSPACE_BUS_EVENT.DELETED)
  onDeleted(event: WorkspaceDeletedPayload): void {
    const { workspaceId, userIds, projectIds } = event

    this.realtimeService.revokeWorkspaceAccess(userIds, workspaceId, projectIds)
  }
}
