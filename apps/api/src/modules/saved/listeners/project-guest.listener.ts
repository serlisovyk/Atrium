import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { type ProjectGuestRemovedPayload } from '@modules/tracker/projects/guests'
import { PROJECT_GUEST_BUS_EVENT } from '@shared/constants'
import { SavedService } from '../saved.service'

@Injectable()
export class ProjectGuestSavedListener {
  constructor(private readonly savedService: SavedService) {}

  @OnEvent(PROJECT_GUEST_BUS_EVENT.REMOVED)
  onRemoved(event: ProjectGuestRemovedPayload): Promise<void> {
    const { userId, projectId } = event

    return this.savedService.removeOfGuest(userId, projectId)
  }
}
