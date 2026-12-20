import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT, type NotificationCreatedEvent } from '@atrium/shared'
import { type NotificationRef } from '@modules/activity/notifications'
import { OnBusEvent } from '@common/events'
import { NOTIFICATION_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class NotificationListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(NOTIFICATION_BUS_EVENT.CREATED)
  onCreated(event: NotificationRef): void {
    const { id, userId, type } = event

    const payload: NotificationCreatedEvent = { id, type }

    this.realtimeService.toUser(userId, SOCKET_EVENT.NOTIFICATION_CREATED, payload)
  }
}
