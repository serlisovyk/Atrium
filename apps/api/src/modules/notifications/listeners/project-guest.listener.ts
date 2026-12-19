import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import {
  type ProjectGuestAddedPayload,
  type ProjectGuestRemovedPayload,
} from '@modules/tracker/projects/guests'
import { PROJECT_GUEST_BUS_EVENT } from '@shared/constants'
import { NotificationsQueueService } from '../notifications-queue.service'
import { NotificationsService } from '../notifications.service'

@Injectable()
export class ProjectGuestNotificationsListener {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly queueService: NotificationsQueueService,
  ) {}

  @OnEvent(PROJECT_GUEST_BUS_EVENT.ADDED)
  onAdded(event: ProjectGuestAddedPayload): void {
    const { workspaceId, projectId, actorId, userId, addedAt } = event

    this.queueService.enqueue(
      NOTIFICATION_TYPE.PROJECT_GUEST_ADDED,
      { workspaceId, projectId, actorId, userId },
      [projectId, userId, Date.parse(addedAt)],
    )
  }

  @OnEvent(PROJECT_GUEST_BUS_EVENT.REMOVED)
  onRemoved(event: ProjectGuestRemovedPayload): Promise<void> {
    const { userId, projectId } = event

    return this.notificationsService.removeOfGuest(userId, projectId)
  }
}
