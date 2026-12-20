import { Injectable } from '@nestjs/common'
import { type WorkspaceDeletedPayload } from '@modules/workspaces/workspaces'
import { OnBusEvent } from '@common/events'
import { WORKSPACE_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class WorkspaceListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(WORKSPACE_BUS_EVENT.DELETED)
  onDeleted(event: WorkspaceDeletedPayload): void {
    const { workspaceId, userIds, projectIds } = event

    this.realtimeService.revokeWorkspaceAccess(userIds, workspaceId, projectIds)
  }
}
