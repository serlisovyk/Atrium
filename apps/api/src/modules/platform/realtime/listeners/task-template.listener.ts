import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { SOCKET_EVENT } from '@atrium/shared'
import {
  type TaskTemplateChangedPayload,
  type TaskTemplateDeletedPayload,
} from '@modules/tracker/tasks/templates'
import { TASK_TEMPLATE_BUS_EVENT } from '@shared/constants'
import { RealtimeService } from '../realtime.service'

@Injectable()
export class TaskTemplateListener {
  constructor(private readonly realtimeService: RealtimeService) {}

  @OnEvent(TASK_TEMPLATE_BUS_EVENT.CREATED)
  onCreated(event: TaskTemplateChangedPayload): void {
    const { projectId, template } = event

    this.realtimeService.publishToProject(
      projectId,
      SOCKET_EVENT.TASK_TEMPLATE_CREATED,
      { projectId, template },
    )
  }

  @OnEvent(TASK_TEMPLATE_BUS_EVENT.UPDATED)
  onUpdated(event: TaskTemplateChangedPayload): void {
    const { projectId, template } = event

    this.realtimeService.publishToProject(
      projectId,
      SOCKET_EVENT.TASK_TEMPLATE_UPDATED,
      { projectId, template },
    )
  }

  @OnEvent(TASK_TEMPLATE_BUS_EVENT.DELETED)
  onDeleted(event: TaskTemplateDeletedPayload): void {
    const { projectId, templateId } = event

    this.realtimeService.publishToProject(
      projectId,
      SOCKET_EVENT.TASK_TEMPLATE_DELETED,
      { projectId, templateId },
    )
  }
}
