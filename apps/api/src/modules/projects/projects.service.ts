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
  type CreateProjectRequest,
  type DeleteProjectRequest,
  type ProjectResponse,
  type ProjectsResponse,
  type UpdateProjectRequest,
} from '@atrium/shared'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { AuditService } from '@modules/audit'
import type { WorkspaceContext } from '@modules/workspaces'
import {
  KEY_TAKEN_MESSAGE,
  PROJECT_ARCHIVED_MESSAGE,
  PROJECT_KEY_MISMATCH_MESSAGE,
  PROJECT_NOT_FOUND_MESSAGE,
  PROJECT_ORDER,
  PROJECT_SELECT,
} from './projects.constants'
import type { ProjectRow } from './projects.types'
import { toProject, toVisibleProjectsWhere } from './projects.utils'

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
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
    { name, key, description }: CreateProjectRequest,
  ): Promise<ProjectResponse> {
    try {
      const row = await this.prisma.$transaction(async (transaction) => {
        const created = await transaction.project.create({
          data: { workspaceId: workspace.id, name, key, description },
          select: PROJECT_SELECT,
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

      return { project: toProject(row) }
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

    return { project: toProject(row) }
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

    await this.prisma.$transaction(async (transaction) => {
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
    })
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

    return { project: toProject(row) }
  }
}
