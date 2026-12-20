import { Injectable } from '@nestjs/common'
import {
  type MemberRemovedPayload,
  type MemberRoleChangedPayload,
} from '@modules/workspaces/members'
import { OnBusEvent } from '@common/events'
import { MEMBER_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class MemberListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(MEMBER_BUS_EVENT.ROLE_CHANGED)
  onRoleChanged(event: MemberRoleChangedPayload): void {
    const { workspaceId, userId, resyncProjectIds, projectIds } = event

    this.resync(resyncProjectIds)

    if (!event.isAccessRevoked) return

    this.realtimeService.revokeWorkspaceAccess([userId], workspaceId, projectIds)
  }

  @OnBusEvent(MEMBER_BUS_EVENT.REMOVED)
  onRemoved(event: MemberRemovedPayload): void {
    const { workspaceId, userId, resyncProjectIds, projectIds } = event

    this.resync(resyncProjectIds)

    this.realtimeService.revokeWorkspaceAccess([userId], workspaceId, projectIds)
  }

  private resync(projectIds: readonly string[]): void {
    for (const projectId of projectIds) {
      this.realtimeService.publishResync(projectId)
    }
  }
}
