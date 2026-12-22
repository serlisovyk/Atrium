import { Injectable } from '@nestjs/common'
import { type WorkspaceDeletedPayload } from '@modules/workspaces/workspaces'
import { OnBusEvent } from '@common/events'
import { WORKSPACE_BUS_EVENT } from '@shared/constants'
import { FileRemovalQueueService } from '../file-removal-queue.service'

@Injectable()
export class WorkspaceFilesListener {
  constructor(private readonly queueService: FileRemovalQueueService) {}

  @OnBusEvent(WORKSPACE_BUS_EVENT.DELETED)
  onDeleted({ workspaceId }: WorkspaceDeletedPayload): void {
    this.queueService.enqueueWorkspace(workspaceId)
  }
}
