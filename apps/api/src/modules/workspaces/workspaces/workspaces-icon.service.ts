import { Injectable, NotFoundException } from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  FILE_PURPOSE,
  type WorkspaceResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { FileAssignmentService } from '@modules/platform/files/assignment'
import { ICON_CHANGE } from '@modules/platform/files/icons'
import {
  WORKSPACE_NOT_FOUND_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { WorkspacesService } from './workspaces.service'
import { WorkspacesRepository } from './workspaces.repository'

@Injectable()
export class WorkspacesIconService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly workspacesService: WorkspacesService,
    private readonly fileAssignmentService: FileAssignmentService,
    private readonly auditService: AuditService,
  ) {}

  async setIcon(
    userId: string,
    context: WorkspaceContext,
    fileId: string,
  ): Promise<WorkspaceResponse> {
    const isChanged = await this.replace(userId, context, fileId)

    const response = await this.workspacesService.get(context)

    if (isChanged) {
      await this.workspacesService.announceUpdate(response.workspace)
    }

    return response
  }

  async removeIcon(userId: string, context: WorkspaceContext): Promise<void> {
    const isChanged = await this.replace(userId, context, null)

    if (!isChanged) return

    const { workspace } = await this.workspacesService.get(context)

    await this.workspacesService.announceUpdate(workspace)
  }

  private async replace(
    userId: string,
    { workspace }: WorkspaceContext,
    fileId: string | null,
  ): Promise<boolean> {
    const { replacedId, isChanged } = await this.prisma.runTransaction(async () => {
      const locked = await this.workspacesRepository.lockIcon(workspace.id)

      if (!locked) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

      if (fileId) {
        await this.fileAssignmentService.assertTakeable({
          id: fileId,
          uploadedById: userId,
          workspaceId: workspace.id,
          purpose: FILE_PURPOSE.WORKSPACE_ICON,
        })
      }

      const { iconFileId } = locked

      if (iconFileId === fileId) return { replacedId: null, isChanged: false }

      await this.workspacesRepository.updateIconFile(workspace.id, fileId)

      if (iconFileId) await this.fileAssignmentService.release(iconFileId)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.WORKSPACE_RENAMED,
        actorId: userId,
        workspaceId: workspace.id,
        details: {
          from: workspace.name,
          to: workspace.name,
          icon: fileId ? ICON_CHANGE.SET : ICON_CHANGE.REMOVED,
        },
      })

      return { replacedId: iconFileId, isChanged: true }
    })

    if (replacedId) this.fileAssignmentService.queueRemoval(replacedId)

    return isChanged
  }
}
