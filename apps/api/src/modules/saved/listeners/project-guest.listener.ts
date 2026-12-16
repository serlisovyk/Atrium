import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import {
  PROJECT_GUEST_BUS_EVENT,
  type ProjectGuestRemovedPayload,
} from '@modules/tracker/projects/guests'
import { SavedService } from '../saved.service'

@Injectable()
export class ProjectGuestSavedListener {
  constructor(private readonly savedService: SavedService) {}

  @OnEvent(PROJECT_GUEST_BUS_EVENT.REMOVED)
  onRemoved(event: ProjectGuestRemovedPayload): Promise<void> {
    const { userId, projectId } = event

    return this.savedService.deleteOfGuest(userId, projectId)
  }
}
