import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  DEFAULT_LANGUAGE,
  FIELD_ERROR_CODE,
  SOCKET_EVENT,
  type CreateProjectRequest,
  type DeleteProjectRequest,
  type Language,
  type ProjectResponse,
  type ProjectsResponse,
  type UpdateProjectRequest,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { UsersService } from '@modules/identity/users'
import { RealtimeService } from '@modules/realtime'
import { LabelsService } from '@modules/tracker/labels'
import { StatusesService } from '@modules/tracker/statuses'
import { TaskTimersService, type ClosedTimer } from '@modules/tracker/task-timers'
import {
  WorkspaceAccessService,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import {
  isUniqueConstraintError,
  PrismaService,
  type Prisma,
  type DbClient,
} from '@common/prisma'
import { toProject } from './projects.utils'
import {
  KEY_TAKEN_MESSAGE,
  PROJECT_KEY_MISMATCH_MESSAGE,
  PROJECT_ORDER,
  PROJECT_SELECT,
  STATUS_SOURCE_NOT_FOUND_MESSAGE,
} from './projects.constants'
import { ProjectAccessService, toVisibleProjectsWhere } from './access'

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeService: RealtimeService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly statusesService: StatusesService,
    private readonly labelsService: LabelsService,
    private readonly usersService: UsersService,
    private readonly taskTimersService: TaskTimersService,
  ) {}

  async list(context: WorkspaceContext, userId: string): Promise<ProjectsResponse> {
    const rows = await this.prisma.project.findMany({
      where: toVisibleProjectsWhere(context, userId),
      select: PROJECT_SELECT,
      orderBy: [...PROJECT_ORDER],
    })

    return { projects: rows.map(toProject) }
  }

  async nextTaskNumber(
    projectId: string,
    client: DbClient<'project'> = this.prisma,
  ): Promise<number> {
    const { taskCounter } = await client.project.update({
      where: { id: projectId },
      data: { taskCounter: { increment: 1 } },
      select: { taskCounter: true },
    })

    return taskCounter
  }

  async nextSprintNumber(
    projectId: string,
    client: DbClient<'project'> = this.prisma,
  ): Promise<number> {
    const { sprintCounter } = await client.project.update({
      where: { id: projectId },
      data: { sprintCounter: { increment: 1 } },
      select: { sprintCounter: true },
    })

    return sprintCounter
  }

  async lock(
    projectId: string,
    client: DbClient<'$queryRaw'> = this.prisma,
  ): Promise<void> {
    await client.$queryRaw`SELECT "id" FROM "projects" WHERE "id" = ${projectId}::uuid FOR UPDATE`
  }

  async findIds(
    workspaceId: string,
    client: DbClient<'project'> = this.prisma,
  ): Promise<string[]> {
    const projects = await client.project.findMany({
      where: { workspaceId },
      select: { id: true },
    })

    return projects.map(({ id }) => id)
  }

  async open(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectResponse> {
    const row = await this.projectAccessService.findVisible(context, userId, key)

    return { project: toProject(row) }
  }

  async create(
    { workspace }: WorkspaceContext,
    userId: string,
    request: CreateProjectRequest,
  ): Promise<ProjectResponse> {
    const { name, key, description, copyStatusesFrom } = request

    try {
      const row = await this.prisma.$transaction(async (transaction) => {
        const sourceProjectId = await this.findSourceProjectId(
          transaction,
          workspace.id,
          copyStatusesFrom,
        )

        const created = await transaction.project.create({
          data: { workspaceId: workspace.id, name, key, description },
          select: PROJECT_SELECT,
        })

        await this.seed(transaction, created.id, sourceProjectId, userId)

        await this.auditService.record(
          {
            type: AUDIT_EVENT_TYPE.PROJECT_CREATED,
            actorId: userId,
            workspaceId: workspace.id,
            details: { projectId: created.id, name, key },
          },
          transaction,
        )

        return created
      })

      const project = toProject(row)

      this.realtimeService.publishToWorkspace(
        workspace.id,
        SOCKET_EVENT.PROJECT_CREATED,
        { project },
      )

      return { project }
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: KEY_TAKEN_MESSAGE,
        details: { key: FIELD_ERROR_CODE.KEY_TAKEN },
      })
    }
  }

  async update(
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

    const row = await this.prisma.$transaction(async (transaction) => {
      const updatedProject = await transaction.project.update({
        where: { id: project.id },
        data: changes,
        select: PROJECT_SELECT,
      })

      if (updatedProject.name !== project.name) {
        await this.auditService.record(
          {
            type: AUDIT_EVENT_TYPE.PROJECT_RENAMED,
            actorId: userId,
            workspaceId: context.workspace.id,
            details: {
              projectId: project.id,
              key: project.key,
              from: project.name,
              to: updatedProject.name,
            },
          },
          transaction,
        )
      }

      return updatedProject
    })

    const updated = toProject(row)

    this.realtimeService.publishToWorkspace(
      context.workspace.id,
      SOCKET_EVENT.PROJECT_UPDATED,
      { project: updated },
    )

    return { project: updated }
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

  async delete(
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

    const { userIds, timers } = await this.prisma.$transaction(
      async (transaction) => {
        const viewerIds = await this.workspaceAccessService.findProjectViewerIds(
          context.workspace.id,
          project.id,
          transaction,
        )

        const running = await this.taskTimersService.findInProject(
          project.id,
          transaction,
        )

        await transaction.project.delete({ where: { id: project.id } })

        await this.auditService.record(
          {
            type: AUDIT_EVENT_TYPE.PROJECT_DELETED,
            actorId: userId,
            workspaceId: context.workspace.id,
            details: { projectId: project.id, name: project.name, key: project.key },
          },
          transaction,
        )

        return { userIds: viewerIds, timers: running }
      },
    )

    this.taskTimersService.publishDiscarded(timers)

    this.realtimeService.publishToWorkspace(
      context.workspace.id,
      SOCKET_EVENT.PROJECT_DELETED,
      { projectId: project.id },
    )

    this.realtimeService.revokeProjectAccess(
      userIds,
      context.workspace.id,
      project.id,
    )
  }

  private async setArchived(
    context: WorkspaceContext,
    userId: string,
    key: string,
    isArchived: boolean,
  ): Promise<ProjectResponse> {
    const project = await this.projectAccessService.findVisible(context, userId, key)

    if (Boolean(project.archivedAt) === isArchived) {
      return { project: toProject(project) }
    }

    const { row, closed } = await this.prisma.$transaction(async (transaction) => {
      const updatedProject = await transaction.project.update({
        where: { id: project.id },
        data: { archivedAt: isArchived ? new Date() : null },
        select: PROJECT_SELECT,
      })

      await this.auditService.record(
        {
          type: isArchived
            ? AUDIT_EVENT_TYPE.PROJECT_ARCHIVED
            : AUDIT_EVENT_TYPE.PROJECT_RESTORED,
          actorId: userId,
          workspaceId: context.workspace.id,
          details: { projectId: project.id, name: project.name, key: project.key },
        },
        transaction,
      )

      const stopped = await this.closeTimers(isArchived, project.id, transaction)

      return { row: updatedProject, closed: stopped }
    })

    const updated = toProject(row)

    this.realtimeService.publishToWorkspace(
      context.workspace.id,
      isArchived ? SOCKET_EVENT.PROJECT_ARCHIVED : SOCKET_EVENT.PROJECT_RESTORED,
      { project: updated },
    )

    await this.taskTimersService.announceStops(closed)

    return { project: updated }
  }

  private async closeTimers(
    isArchived: boolean,
    projectId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<ClosedTimer[]> {
    if (!isArchived) return []

    return this.taskTimersService.closeInProject(projectId, transaction)
  }

  private async findSourceProjectId(
    transaction: Prisma.TransactionClient,
    workspaceId: string,
    copyStatusesFrom: string | undefined,
  ): Promise<string | null> {
    if (!copyStatusesFrom) return null

    const source = await transaction.project.findFirst({
      where: { workspaceId, key: copyStatusesFrom },
      select: { id: true },
    })

    if (source) return source.id

    throw new BadRequestException({
      message: STATUS_SOURCE_NOT_FOUND_MESSAGE,
      details: { copyStatusesFrom: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async findLanguage(
    transaction: Prisma.TransactionClient,
    userId: string,
  ): Promise<Language> {
    const language = await this.usersService.findLanguage(userId, transaction)

    return language ?? DEFAULT_LANGUAGE
  }

  private async seed(
    transaction: Prisma.TransactionClient,
    projectId: string,
    sourceProjectId: string | null,
    authorId: string,
  ): Promise<void> {
    if (!sourceProjectId) {
      const language = await this.findLanguage(transaction, authorId)

      await this.statusesService.createDefaults(projectId, language, transaction)

      return
    }

    await this.statusesService.copy(sourceProjectId, projectId, transaction)

    await this.labelsService.copy(sourceProjectId, projectId, transaction)
  }
}
