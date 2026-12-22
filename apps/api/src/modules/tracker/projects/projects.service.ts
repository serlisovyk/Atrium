import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  FIELD_ERROR_CODE,
  type CreateProjectRequest,
  type DeleteProjectRequest,
  type Project,
  type ProjectResponse,
  type ProjectWithSaved,
  type ProjectsResponse,
  type UpdateProjectRequest,
} from '@atrium/shared'
import { SavedService } from '@modules/activity/saved'
import { AuditService } from '@modules/platform/audit'
import { IconUrlsService } from '@modules/platform/files/icons'
import { TaskTimersService } from '@modules/tracker/task-timers'
import {
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { PROJECT_BUS_EVENT } from '@shared/constants'
import { ProjectsSetupService } from './projects-setup.service'
import { ProjectsRepository } from './projects.repository'
import { toProject, toProjectListItem } from './projects.utils'
import {
  KEY_TAKEN_MESSAGE,
  PROJECT_KEY_MISMATCH_MESSAGE,
} from './projects.constants'
import type {
  ProjectChangedPayload,
  ProjectDeletedPayload,
  ProjectRow,
  ProjectWithIconRow,
} from './projects.types'
import { ProjectAccessService } from './access'

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsRepository: ProjectsRepository,
    private readonly auditService: AuditService,
    private readonly eventEmitter: EventEmitter2,
    private readonly projectAccessService: ProjectAccessService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly projectsSetupService: ProjectsSetupService,
    private readonly taskTimersService: TaskTimersService,
    private readonly savedService: SavedService,
    private readonly iconUrlsService: IconUrlsService,
  ) {}

  async list(context: WorkspaceContext, userId: string): Promise<ProjectsResponse> {
    const rows = await this.projectsRepository.selectVisible(context, userId)

    const savedIds = await this.savedService.findSavedProjectIds(
      userId,
      rows.map(({ id }) => id),
    )

    const views = await this.iconUrlsService.replaceFiles(rows)

    return {
      projects: views.map((row) => toProjectListItem(row, savedIds.has(row.id))),
    }
  }

  nextTaskNumber(projectId: string): Promise<number> {
    return this.projectsRepository.incrementTaskCounter(projectId)
  }

  nextSprintNumber(projectId: string): Promise<number> {
    return this.projectsRepository.incrementSprintCounter(projectId)
  }

  takeLock(projectId: string): Promise<void> {
    return this.projectsRepository.lock(projectId)
  }

  findKeysIn(workspaceId: string, keys: readonly string[]): Promise<string[]> {
    return this.projectsRepository.selectKeysIn(workspaceId, keys)
  }

  findIds(workspaceId: string): Promise<string[]> {
    return this.projectsRepository.selectIdsOfWorkspace(workspaceId)
  }

  async open(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectResponse> {
    const row = await this.projectAccessService.findVisible(context, userId, key)

    const iconed = await this.findIconed(row)

    const project = await this.present(iconed)

    const markedProject = await this.markSaved(userId, project)

    return { project: markedProject }
  }

  async create(
    { workspace }: WorkspaceContext,
    userId: string,
    request: CreateProjectRequest,
  ): Promise<ProjectResponse> {
    const { name, key, description, copyStatusesFrom } = request

    try {
      const row = await this.prisma.runTransaction(async () => {
        await this.projectsSetupService.assertUnderLimit(workspace.id)

        const sourceProjectId = await this.projectsSetupService.findSourceProjectId(
          workspace.id,
          copyStatusesFrom,
        )

        const created = await this.projectsRepository.insert({
          workspaceId: workspace.id,
          name,
          key,
          description,
        })

        await this.projectsSetupService.seed(created.id, sourceProjectId, userId)

        await this.auditService.record({
          type: AUDIT_EVENT_TYPE.PROJECT_CREATED,
          actorId: userId,
          workspaceId: workspace.id,
          details: { projectId: created.id, name, key },
        })

        return created
      })

      const project = await this.present(row)

      const event: ProjectChangedPayload = { workspaceId: workspace.id, project }

      await emitBusEvent(this.eventEmitter, PROJECT_BUS_EVENT.CREATED, event)

      return { project: { ...project, isSaved: false } }
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: KEY_TAKEN_MESSAGE,
        details: { key: FIELD_ERROR_CODE.KEY_TAKEN },
      })
    }
  }

  async change(
    context: WorkspaceContext,
    userId: string,
    key: string,
    changes: UpdateProjectRequest,
  ): Promise<ProjectResponse> {
    const project = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const row = await this.prisma.runTransaction(async () => {
      const updatedProject = await this.projectsRepository.update(
        project.id,
        changes,
      )

      if (updatedProject.name !== project.name) {
        await this.auditService.record({
          type: AUDIT_EVENT_TYPE.PROJECT_RENAMED,
          actorId: userId,
          workspaceId: context.workspace.id,
          details: {
            projectId: project.id,
            key: project.key,
            from: project.name,
            to: updatedProject.name,
          },
        })
      }

      return updatedProject
    })

    const updated = await this.present(row)

    const event: ProjectChangedPayload = {
      workspaceId: context.workspace.id,
      project: updated,
    }

    await emitBusEvent(this.eventEmitter, PROJECT_BUS_EVENT.UPDATED, event)

    const markedProject = await this.markSaved(userId, updated)

    return { project: markedProject }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    { key: confirmation }: DeleteProjectRequest,
  ): Promise<void> {
    const project = await this.projectAccessService.findVisible(context, userId, key)

    if (confirmation !== project.key) {
      throw new BadRequestException({
        message: PROJECT_KEY_MISMATCH_MESSAGE,
        details: { key: FIELD_ERROR_CODE.INVALID },
      })
    }

    const { userIds, timers, iconFileId } = await this.prisma.runTransaction(
      async () => {
        const viewerIds = await this.workspaceAccessService.findProjectViewerIds(
          context.workspace.id,
          project.id,
        )

        const running = await this.taskTimersService.findInProject(project.id)

        const deleted = await this.projectsRepository.delete(project.id)

        await this.auditService.record({
          type: AUDIT_EVENT_TYPE.PROJECT_DELETED,
          actorId: userId,
          workspaceId: context.workspace.id,
          details: { projectId: project.id, name: project.name, key: project.key },
        })

        return {
          userIds: viewerIds,
          timers: running,
          iconFileId: deleted.iconFileId,
        }
      },
    )

    await this.taskTimersService.announceDiscarded(timers)

    const event: ProjectDeletedPayload = {
      workspaceId: context.workspace.id,
      projectId: project.id,
      userIds,
      iconFileId,
    }

    await emitBusEvent(this.eventEmitter, PROJECT_BUS_EVENT.DELETED, event)
  }

  async findIconed(row: ProjectRow): Promise<ProjectWithIconRow> {
    const iconFile = await this.projectsRepository.selectIconFile(row.id)

    return { ...row, iconFile }
  }

  async present(row: ProjectWithIconRow): Promise<Project> {
    const view = await this.iconUrlsService.replaceFile(row)

    return toProject(view)
  }

  async markSaved(userId: string, project: Project): Promise<ProjectWithSaved> {
    const savedIds = await this.savedService.findSavedProjectIds(userId, [
      project.id,
    ])

    const isSaved = savedIds.has(project.id)

    return { ...project, isSaved }
  }

  async findIconUrls(
    workspaceId: string,
    projectIds: string[],
  ): Promise<Map<string, string | null>> {
    const rows = await this.projectsRepository.selectIconFiles(
      workspaceId,
      projectIds,
    )

    const views = await this.iconUrlsService.replaceFiles(rows)

    return new Map(views.map(({ id, iconUrl }) => [id, iconUrl]))
  }
}
