import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { AUDIT_EVENT_TYPE, FILE_PURPOSE, type ProjectResponse } from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { FileAssignmentService } from '@modules/platform/files/assignment'
import { ICON_CHANGE } from '@modules/platform/files/icons'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { PROJECT_BUS_EVENT, PROJECT_NOT_FOUND_MESSAGE } from '@shared/constants'
import { ProjectsService } from '../projects.service'
import type { ProjectChangedPayload } from '../projects.types'
import { ProjectAccessService } from '../access'
import { ProjectIconRepository } from './project-icon.repository'
import { PROJECT_ICON_TAKEN_MESSAGE } from './project-icon.constants'
import type { IconReplacement } from './project-icon.types'

@Injectable()
export class ProjectIconService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectIconRepository: ProjectIconRepository,
    private readonly projectsService: ProjectsService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly fileAssignmentService: FileAssignmentService,
    private readonly auditService: AuditService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async setIcon(
    context: WorkspaceContext,
    userId: string,
    key: string,
    fileId: string,
  ): Promise<ProjectResponse> {
    await this.replace(context, userId, key, fileId)

    return this.projectsService.open(context, userId, key)
  }

  removeIcon(context: WorkspaceContext, userId: string, key: string): Promise<void> {
    return this.replace(context, userId, key, null)
  }

  private async replace(
    context: WorkspaceContext,
    userId: string,
    key: string,
    fileId: string | null,
  ): Promise<void> {
    const project = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const workspaceId = context.workspace.id

    const replacement = await this.commit(async () => {
      const locked = await this.projectIconRepository.lockIcon(project.id)

      if (!locked) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)

      if (fileId) {
        await this.fileAssignmentService.assertTakeable({
          id: fileId,
          uploadedById: userId,
          workspaceId,
          purpose: FILE_PURPOSE.PROJECT_ICON,
        })
      }

      const { iconFileId } = locked

      if (iconFileId === fileId) return null

      const row = await this.projectIconRepository.updateIconFile(project.id, fileId)

      if (iconFileId) await this.fileAssignmentService.release(iconFileId)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.PROJECT_RENAMED,
        actorId: userId,
        workspaceId,
        details: {
          projectId: project.id,
          key: project.key,
          from: project.name,
          to: project.name,
          icon: fileId ? ICON_CHANGE.SET : ICON_CHANGE.REMOVED,
        },
      })

      return { row, replacedId: iconFileId }
    })

    if (!replacement) return

    const { row, replacedId } = replacement

    if (replacedId) this.fileAssignmentService.queueRemoval(replacedId)

    const changed = await this.projectsService.present(row)

    const event: ProjectChangedPayload = { workspaceId, project: changed }

    await emitBusEvent(this.eventEmitter, PROJECT_BUS_EVENT.UPDATED, event)
  }

  private async commit(
    write: () => Promise<IconReplacement | null>,
  ): Promise<IconReplacement | null> {
    try {
      return await this.prisma.runTransaction(write)
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException(PROJECT_ICON_TAKEN_MESSAGE)
    }
  }
}
