import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import {
  PROJECT_GUEST_BUS_EVENT,
  type ProjectGuestRemovedPayload,
} from '@modules/tracker/projects/guests'
import { NotificationsService } from '../notifications.service'

@Injectable()
export class ProjectGuestNotificationsListener {
  constructor(private readonly notificationsService: NotificationsService) {}

  @OnEvent(PROJECT_GUEST_BUS_EVENT.REMOVED)
  onRemoved(event: ProjectGuestRemovedPayload): Promise<void> {
    const { userId, projectId } = event

    return this.notificationsService.deleteOfGuest(userId, projectId)
  }
}
