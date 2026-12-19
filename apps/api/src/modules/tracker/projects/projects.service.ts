import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  AUDIT_EVENT_TYPE,
  DEFAULT_LANGUAGE,
  FIELD_ERROR_CODE,
  type CreateProjectRequest,
  type DeleteProjectRequest,
  type Language,
  type ProjectResponse,
  type ProjectWithSaved,
  type ProjectsResponse,
  type UpdateProjectRequest,
} from '@atrium/shared'
import { SavedService } from '@modules/activity/saved'
import { UsersService } from '@modules/identity/users'
import { AuditService } from '@modules/platform/audit'
import { LabelsService } from '@modules/tracker/labels'
import { StatusesService } from '@modules/tracker/statuses'
import { TaskTimersService, type ClosedTimer } from '@modules/tracker/task-timers'
import {
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { PROJECT_BUS_EVENT } from '@shared/constants'
import { ProjectsRepository } from './projects.repository'
import { toProject, toProjectListItem, toProjectWithSaved } from './projects.utils'
import {
  KEY_TAKEN_MESSAGE,
  PROJECT_KEY_MISMATCH_MESSAGE,
  STATUS_SOURCE_NOT_FOUND_MESSAGE,
} from './projects.constants'
import type {
  ProjectChangedPayload,
  ProjectDeletedPayload,
  ProjectRow,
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
    private readonly statusesService: StatusesService,
    private readonly labelsService: LabelsService,
    private readonly usersService: UsersService,
    private readonly taskTimersService: TaskTimersService,
    private readonly savedService: SavedService,
  ) {}

  async list(context: WorkspaceContext, userId: string): Promise<ProjectsResponse> {
    const rows = await this.projectsRepository.selectVisible(context, userId)

    const savedIds = await this.savedService.findSavedProjectIds(
      userId,
      rows.map(({ id }) => id),
    )

    return {
      projects: rows.map((row) => toProjectListItem(row, savedIds.has(row.id))),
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

    return { project: await this.markSaved(userId, row) }
  }

  async create(
    { workspace }: WorkspaceContext,
    userId: string,
    request: CreateProjectRequest,
  ): Promise<ProjectResponse> {
    const { name, key, description, copyStatusesFrom } = request

    try {
      const row = await this.prisma.runTransaction(async () => {
        const sourceProjectId = await this.findSourceProjectId(
          workspace.id,
          copyStatusesFrom,
        )

        const created = await this.projectsRepository.insert({
          workspaceId: workspace.id,
          name,
          key,
          description,
        })

        await this.seed(created.id, sourceProjectId, userId)

        await this.auditService.record({
          type: AUDIT_EVENT_TYPE.PROJECT_CREATED,
          actorId: userId,
          workspaceId: workspace.id,
          details: { projectId: created.id, name, key },
        })

        return created
      })

      const project = toProject(row)

      const event: ProjectChangedPayload = { workspaceId: workspace.id, project }

      await this.eventEmitter.emitAsync(PROJECT_BUS_EVENT.CREATED, event)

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

    const updated = toProject(row)

    const event: ProjectChangedPayload = {
      workspaceId: context.workspace.id,
      project: updated,
    }

    await this.eventEmitter.emitAsync(PROJECT_BUS_EVENT.UPDATED, event)

    return { project: await this.markSaved(userId, row) }
  }

  archive(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectResponse> {
    return this.setArchived(context, userId, key, true)
  }

  restore(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectResponse> {
    return this.setArchived(context, userId, key, false)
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

    const { userIds, timers } = await this.prisma.runTransaction(async () => {
      const viewerIds = await this.workspaceAccessService.findProjectViewerIds(
        context.workspace.id,
        project.id,
      )

      const running = await this.taskTimersService.findInProject(project.id)

      await this.projectsRepository.delete(project.id)

      await this.auditService.record({
        type: AUDIT_EVENT_TYPE.PROJECT_DELETED,
        actorId: userId,
        workspaceId: context.workspace.id,
        details: { projectId: project.id, name: project.name, key: project.key },
      })

      return { userIds: viewerIds, timers: running }
    })

    await this.taskTimersService.announceDiscarded(timers)

    const event: ProjectDeletedPayload = {
      workspaceId: context.workspace.id,
      projectId: project.id,
      userIds,
    }

    await this.eventEmitter.emitAsync(PROJECT_BUS_EVENT.DELETED, event)
  }

  private async setArchived(
    context: WorkspaceContext,
    userId: string,
    key: string,
    isArchived: boolean,
  ): Promise<ProjectResponse> {
    const project = await this.projectAccessService.findVisible(context, userId, key)

    if (Boolean(project.archivedAt) === isArchived) {
      return { project: await this.markSaved(userId, project) }
    }

    const { row, closed } = await this.prisma.runTransaction(async () => {
      const updatedProject = await this.projectsRepository.updateArchivedAt(
        project.id,
        isArchived ? new Date() : null,
      )

      await this.auditService.record({
        type: isArchived
          ? AUDIT_EVENT_TYPE.PROJECT_ARCHIVED
          : AUDIT_EVENT_TYPE.PROJECT_RESTORED,
        actorId: userId,
        workspaceId: context.workspace.id,
        details: { projectId: project.id, name: project.name, key: project.key },
      })

      const stopped = await this.closeTimers(isArchived, project.id)

      return { row: updatedProject, closed: stopped }
    })

    const updated = toProject(row)

    const event: ProjectChangedPayload = {
      workspaceId: context.workspace.id,
      project: updated,
    }

    await this.eventEmitter.emitAsync(
      isArchived ? PROJECT_BUS_EVENT.ARCHIVED : PROJECT_BUS_EVENT.RESTORED,
      event,
    )

    await this.taskTimersService.announceStops(closed)

    return { project: await this.markSaved(userId, row) }
  }

  private async markSaved(
    userId: string,
    row: ProjectRow,
  ): Promise<ProjectWithSaved> {
    const savedIds = await this.savedService.findSavedProjectIds(userId, [row.id])

    return toProjectWithSaved(row, savedIds.has(row.id))
  }

  private async closeTimers(
    isArchived: boolean,
    projectId: string,
  ): Promise<ClosedTimer[]> {
    if (!isArchived) return []

    return this.taskTimersService.closeInProject(projectId)
  }

  private async findSourceProjectId(
    workspaceId: string,
    copyStatusesFrom: string | undefined,
  ): Promise<string | null> {
    if (!copyStatusesFrom) return null

    const source = await this.projectsRepository.selectRefByKey(
      workspaceId,
      copyStatusesFrom,
    )

    if (source) return source.id

    throw new BadRequestException({
      message: STATUS_SOURCE_NOT_FOUND_MESSAGE,
      details: { copyStatusesFrom: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async findLanguage(userId: string): Promise<Language> {
    const language = await this.usersService.findLanguage(userId)

    return language ?? DEFAULT_LANGUAGE
  }

  private async seed(
    projectId: string,
    sourceProjectId: string | null,
    authorId: string,
  ): Promise<void> {
    if (!sourceProjectId) {
      const language = await this.findLanguage(authorId)

      await this.statusesService.createDefaults(projectId, language)

      return
    }

    await this.statusesService.copy(sourceProjectId, projectId)

    await this.labelsService.copy(sourceProjectId, projectId)
  }
}
