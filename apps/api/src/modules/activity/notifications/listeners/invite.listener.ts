import { Injectable } from '@nestjs/common'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import { type InviteAcceptedPayload } from '@modules/workspaces/invites'
import { OnBusEvent } from '@common/events'
import { INVITE_BUS_EVENT } from '@shared/constants'
import { NotificationsQueueService } from '../queue'

@Injectable()
export class InviteNotificationsListener {
  constructor(private readonly queueService: NotificationsQueueService) {}

  @OnBusEvent(INVITE_BUS_EVENT.ACCEPTED)
  onAccepted(event: InviteAcceptedPayload): void {
    const { inviteId, workspaceId, userId, role } = event

    this.queueService.enqueue(
      NOTIFICATION_TYPE.INVITE_ACCEPTED,
      { workspaceId, userId, role },
      [inviteId, userId],
    )
  }
}
