import { Injectable } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  type AuditEventType,
  type ProjectResponse,
} from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { TaskTimersService } from '@modules/tracker/task-timers'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { PROJECT_BUS_EVENT } from '@shared/constants'
import { ProjectsService } from './projects.service'
import { ProjectsRepository } from './projects.repository'
import { toProject } from './projects.utils'
import type { ProjectChangedPayload, ProjectRow } from './projects.types'
import { ProjectAccessService } from './access'

@Injectable()
export class ProjectsArchiveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsRepository: ProjectsRepository,
    private readonly auditService: AuditService,
    private readonly eventEmitter: EventEmitter2,
    private readonly projectAccessService: ProjectAccessService,
    private readonly taskTimersService: TaskTimersService,
    private readonly projectsService: ProjectsService,
  ) {}

  async archive(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectResponse> {
    const project = await this.projectAccessService.findVisible(context, userId, key)

    if (project.archivedAt) return this.present(userId, project)

    const { row, closed } = await this.prisma.runTransaction(async () => {
      const archivedProject = await this.projectsRepository.updateArchivedAt(
        project.id,
        new Date(),
      )

      await this.record(AUDIT_EVENT_TYPE.PROJECT_ARCHIVED, context, userId, project)

      const stopped = await this.taskTimersService.closeInProject(project.id)

      return { row: archivedProject, closed: stopped }
    })

    await this.announce(PROJECT_BUS_EVENT.ARCHIVED, context, row)

    await this.taskTimersService.announceStops(closed)

    return this.present(userId, row)
  }

  async restore(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectResponse> {
    const project = await this.projectAccessService.findVisible(context, userId, key)

    if (!project.archivedAt) return this.present(userId, project)

    const row = await this.prisma.runTransaction(async () => {
      const restoredProject = await this.projectsRepository.updateArchivedAt(
        project.id,
        null,
      )

      await this.record(AUDIT_EVENT_TYPE.PROJECT_RESTORED, context, userId, project)

      return restoredProject
    })

    await this.announce(PROJECT_BUS_EVENT.RESTORED, context, row)

    return this.present(userId, row)
  }

  private async present(userId: string, row: ProjectRow): Promise<ProjectResponse> {
    const project = await this.projectsService.markSaved(userId, row)

    return { project }
  }

  private async record(
    type: AuditEventType,
    context: WorkspaceContext,
    userId: string,
    { id, name, key }: ProjectRow,
  ): Promise<void> {
    await this.auditService.record({
      type,
      actorId: userId,
      workspaceId: context.workspace.id,
      details: { projectId: id, name, key },
    })
  }

  private async announce(
    busEvent: typeof PROJECT_BUS_EVENT.ARCHIVED | typeof PROJECT_BUS_EVENT.RESTORED,
    context: WorkspaceContext,
    row: ProjectRow,
  ): Promise<void> {
    const event: ProjectChangedPayload = {
      workspaceId: context.workspace.id,
      project: toProject(row),
    }

    await emitBusEvent(this.eventEmitter, busEvent, event)
  }
}
