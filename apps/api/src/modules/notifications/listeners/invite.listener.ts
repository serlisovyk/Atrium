import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import { type InviteAcceptedPayload } from '@modules/workspaces/invites'
import { INVITE_BUS_EVENT } from '@shared/constants'
import { NotificationsQueueService } from '../notifications-queue.service'

@Injectable()
export class InviteNotificationsListener {
  constructor(private readonly queueService: NotificationsQueueService) {}

  @OnEvent(INVITE_BUS_EVENT.ACCEPTED)
  onAccepted(event: InviteAcceptedPayload): void {
    const { inviteId, workspaceId, userId, role } = event

    this.queueService.enqueue(
      NOTIFICATION_TYPE.INVITE_ACCEPTED,
      { workspaceId, userId, role },
      [inviteId, userId],
    )
  }
}
