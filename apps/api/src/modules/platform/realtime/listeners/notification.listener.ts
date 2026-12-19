import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { SOCKET_EVENT, type NotificationCreatedEvent } from '@atrium/shared'
import { type NotificationRef } from '@modules/activity/notifications'
import { NOTIFICATION_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class NotificationListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnEvent(NOTIFICATION_BUS_EVENT.CREATED)
  onCreated(event: NotificationRef): void {
    const { id, userId, type } = event

    const payload: NotificationCreatedEvent = { id, type }

    this.realtimeService.toUser(userId, SOCKET_EVENT.NOTIFICATION_CREATED, payload)
  }
}
