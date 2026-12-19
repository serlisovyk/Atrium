import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { type ProjectGuestRemovedPayload } from '@modules/tracker/projects/guests'
import { PROJECT_GUEST_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class ProjectGuestListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnEvent(PROJECT_GUEST_BUS_EVENT.REMOVED)
  onRemoved(event: ProjectGuestRemovedPayload): void {
    const { workspaceId, projectId, userId, resyncProjectIds } = event

    for (const resyncProjectId of resyncProjectIds) {
      this.realtimeService.publishResync(resyncProjectId)
    }

    this.realtimeService.revokeProjectAccess([userId], workspaceId, projectId)
  }
}
