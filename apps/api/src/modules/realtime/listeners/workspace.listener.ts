import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import {
  WORKSPACE_BUS_EVENT,
  type WorkspaceDeletedPayload,
} from '@modules/workspaces/workspaces'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class WorkspaceListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnEvent(WORKSPACE_BUS_EVENT.DELETED)
  onDeleted(event: WorkspaceDeletedPayload): void {
    const { workspaceId, userIds, projectIds } = event

    this.realtimeService.revokeWorkspaceAccess(userIds, workspaceId, projectIds)
  }
}
