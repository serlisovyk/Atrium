import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type TaskTimeEntryChangedPayload,
  type TaskTimeEntryDeletedPayload,
} from '@modules/tracker/tasks/time-entries'
import { OnBusEvent } from '@common/events'
import { TASK_TIME_ENTRY_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class TaskTimeEntryListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnBusEvent(TASK_TIME_ENTRY_BUS_EVENT.CREATED)
  onCreated(event: TaskTimeEntryChangedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      event,
    )
  }

  @OnBusEvent(TASK_TIME_ENTRY_BUS_EVENT.UPDATED)
  onUpdated(event: TaskTimeEntryChangedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.TIME_ENTRY_UPDATED,
      event,
    )
  }

  @OnBusEvent(TASK_TIME_ENTRY_BUS_EVENT.DELETED)
  onDeleted(event: TaskTimeEntryDeletedPayload): void {
    this.realtimeService.publishToProject(
      event.projectId,
      SOCKET_EVENT.TIME_ENTRY_DELETED,
      event,
    )
  }
}
