import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import {
  SESSION_BUS_EVENT,
  type SessionEndedPayload,
} from '@modules/identity/sessions'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class SessionListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnEvent(SESSION_BUS_EVENT.ENDED)
  onEnded(event: SessionEndedPayload): void {
    this.realtimeService.disconnectUser(event.userId)
  }
}
