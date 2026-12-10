import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  ERROR_CODE,
  FIELD_ERROR_CODE,
  SOCKET_EVENT,
  WORKSPACE_ROLE,
  type CreateProjectRequest,
  type DeleteProjectRequest,
  type ProjectResponse,
  type ProjectsResponse,
  type UpdateProjectRequest,
} from '@atrium/shared'
import { AuditService } from '@modules/audit'
import { RealtimeService } from '@modules/realtime'
import type { WorkspaceContext } from '@modules/workspaces/workspaces'
import { isUniqueConstraintError, PrismaService, type Prisma } from '@common/prisma'
import { LABEL_ORDER, STATUS_ORDER } from '@shared/constants'
import { toVisibleProjectsWhere, withInitialRanks } from '@shared/utils'
import {
  DEFAULT_STATUSES,
  KEY_TAKEN_MESSAGE,
  LABEL_SEED_SELECT,
  PROJECT_ARCHIVED_MESSAGE,
  PROJECT_KEY_MISMATCH_MESSAGE,
  PROJECT_NOT_FOUND_MESSAGE,
  PROJECT_ORDER,
  PROJECT_SELECT,
  STATUS_SEED_SELECT,
  STATUS_SOURCE_NOT_FOUND_MESSAGE,
} from './projects.constants'
import type { ProjectRow, ProjectSeeds } from './projects.types'
import { toProject } from './projects.utils'

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async list(context: WorkspaceContext, userId: string): Promise<ProjectsResponse> {
    const rows = await this.prisma.project.findMany({
      where: toVisibleProjectsWhere(context, userId),
      select: PROJECT_SELECT,
      orderBy: [...PROJECT_ORDER],
    })

    return { projects: rows.map(toProject) }
  }

  async open(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectResponse> {
    const row = await this.findVisible(context, userId, key)

    return { project: toProject(row) }
  }

  async create(
    { workspace }: WorkspaceContext,
    userId: string,
    { name, key, description, copyStatusesFrom }: CreateProjectRequest,
  ): Promise<ProjectResponse> {
    try {
      const row = await this.prisma.$transaction(async (transaction) => {
        const { statusSeeds, labelSeeds } = await this.findSeeds(
          transaction,
          workspace.id,
          copyStatusesFrom,
        )

        const created = await transaction.project.create({
          data: { workspaceId: workspace.id, name, key, description },
          select: PROJECT_SELECT,
        })

        await transaction.status.createMany({
          data: withInitialRanks(statusSeeds).map((status) => ({
            ...status,
            projectId: created.id,
          })),
        })

        await transaction.label.createMany({
          data: labelSeeds.map((label) => ({ ...label, projectId: created.id })),
        })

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

  async findVisible(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectRow> {
    const row = await this.prisma.project.findFirst({
      where: { ...toVisibleProjectsWhere(context, userId), key },
      select: PROJECT_SELECT,
    })

    if (!row) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)

    return row
  }

  async findForWrite(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectRow> {
    const row = await this.findVisible(context, userId, key)

    if (row.archivedAt) {
      throw new ConflictException({
        message: PROJECT_ARCHIVED_MESSAGE,
        code: ERROR_CODE.PROJECT_ARCHIVED,
      })
    }

    return row
  }

  async update(
    context: WorkspaceContext,
    userId: string,
    key: string,
    changes: UpdateProjectRequest,
  ): Promise<ProjectResponse> {
    const project = await this.findForWrite(context, userId, key)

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
    const project = await this.findVisible(context, userId, key)

    if (confirmation !== project.key) {
      throw new BadRequestException({
        message: PROJECT_KEY_MISMATCH_MESSAGE,
        details: { key: FIELD_ERROR_CODE.INVALID },
      })
    }

    const userIds = await this.prisma.$transaction(async (transaction) => {
      const viewers = await transaction.membership.findMany({
        where: {
          workspaceId: context.workspace.id,
          OR: [
            { role: { not: WORKSPACE_ROLE.GUEST } },
            { projects: { some: { projectId: project.id } } },
          ],
        },
        select: { userId: true },
      })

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

      return viewers.map(({ userId }) => userId)
    })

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
    const project = await this.findVisible(context, userId, key)

    if (Boolean(project.archivedAt) === isArchived) {
      return { project: toProject(project) }
    }

    const row = await this.prisma.$transaction(async (transaction) => {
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

      return updatedProject
    })

    const updated = toProject(row)

    this.realtimeService.publishToWorkspace(
      context.workspace.id,
      isArchived ? SOCKET_EVENT.PROJECT_ARCHIVED : SOCKET_EVENT.PROJECT_RESTORED,
      { project: updated },
    )

    return { project: updated }
  }

  private async findSeeds(
    transaction: Pick<Prisma.TransactionClient, 'project' | 'status' | 'label'>,
    workspaceId: string,
    copyStatusesFrom: string | undefined,
  ): Promise<ProjectSeeds> {
    if (!copyStatusesFrom) return { statusSeeds: DEFAULT_STATUSES, labelSeeds: [] }

    const source = await transaction.project.findFirst({
      where: { workspaceId, key: copyStatusesFrom },
      select: { id: true },
    })

    if (!source) {
      throw new BadRequestException({
        message: STATUS_SOURCE_NOT_FOUND_MESSAGE,
        details: { copyStatusesFrom: FIELD_ERROR_CODE.INVALID },
      })
    }

    const [statusSeeds, labelSeeds] = await Promise.all([
      transaction.status.findMany({
        where: { projectId: source.id },
        select: STATUS_SEED_SELECT,
        orderBy: [...STATUS_ORDER],
      }),
      transaction.label.findMany({
        where: { projectId: source.id },
        select: LABEL_SEED_SELECT,
        orderBy: [...LABEL_ORDER],
      }),
    ])

    return { statusSeeds, labelSeeds }
  }
}
