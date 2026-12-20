import { Injectable } from '@nestjs/common'
import { type ProjectGuestRemovedPayload } from '@modules/tracker/projects/guests'
import { OnBusEvent } from '@common/events'
import { PROJECT_GUEST_BUS_EVENT } from '@shared/constants'
import { TaskWatchersService } from '../task-watchers.service'

@Injectable()
export class TaskWatchersGuestListener {
  constructor(private readonly taskWatchersService: TaskWatchersService) {}

  @OnBusEvent(PROJECT_GUEST_BUS_EVENT.REMOVED)
  onRemoved(event: ProjectGuestRemovedPayload): Promise<void> {
    const { userId, projectId } = event

    return this.taskWatchersService.removeOfGuest(userId, projectId)
  }
}
