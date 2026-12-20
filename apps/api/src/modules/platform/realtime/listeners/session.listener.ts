import { Injectable } from '@nestjs/common'
import { type SessionEndedPayload } from '@modules/identity/sessions'
import { OnBusEvent } from '@common/events'
import { SESSION_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class SessionListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(SESSION_BUS_EVENT.ENDED)
  onEnded(event: SessionEndedPayload): void {
    this.realtimeService.disconnectUser(event.userId)
  }
}
