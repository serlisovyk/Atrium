import { Injectable } from '@nestjs/common'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import {
  type ProjectGuestAddedPayload,
  type ProjectGuestRemovedPayload,
} from '@modules/tracker/projects/guests'
import { OnBusEvent } from '@common/events'
import { PROJECT_GUEST_BUS_EVENT } from '@shared/constants'
import { NotificationsService } from '../notifications.service'
import { NotificationsQueueService } from '../queue'

@Injectable()
export class ProjectGuestNotificationsListener {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly queueService: NotificationsQueueService,
  ) {}

  @OnBusEvent(PROJECT_GUEST_BUS_EVENT.ADDED)
  onAdded(event: ProjectGuestAddedPayload): void {
    const { workspaceId, projectId, actorId, userId, addedAt } = event

    this.queueService.enqueue(
      NOTIFICATION_TYPE.PROJECT_GUEST_ADDED,
      { workspaceId, projectId, actorId, userId },
      [projectId, userId, Date.parse(addedAt)],
    )
  }

  @OnBusEvent(PROJECT_GUEST_BUS_EVENT.REMOVED)
  onRemoved(event: ProjectGuestRemovedPayload): Promise<void> {
    const { userId, projectId } = event

    return this.notificationsService.removeOfGuest(userId, projectId)
  }
}
