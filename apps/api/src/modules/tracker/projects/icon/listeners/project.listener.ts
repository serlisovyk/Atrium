import { Injectable } from '@nestjs/common'
import { FileAssignmentService } from '@modules/platform/files/assignment'
import { OnBusEvent } from '@common/events'
import { PROJECT_BUS_EVENT } from '@shared/constants'
import type { ProjectDeletedPayload } from '../../projects.types'

@Injectable()
export class ProjectIconListener {
  constructor(private readonly fileAssignmentService: FileAssignmentService) {}

  @OnBusEvent(PROJECT_BUS_EVENT.DELETED)
  async onDeleted({ iconFileId }: ProjectDeletedPayload): Promise<void> {
    if (!iconFileId) return

    await this.fileAssignmentService.release(iconFileId)

    this.fileAssignmentService.queueRemoval(iconFileId)
  }
}
