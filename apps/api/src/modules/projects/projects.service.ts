import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  FIELD_ERROR_CODE,
  type CreateProjectRequest,
  type ProjectResponse,
  type ProjectsResponse,
} from '@atrium/shared'
import { isUniqueConstraintError, PrismaService } from '@common/prisma'
import { AuditService } from '@modules/audit'
import type { WorkspaceContext } from '@modules/workspaces'
import {
  KEY_TAKEN_MESSAGE,
  PROJECT_NOT_FOUND_MESSAGE,
  PROJECT_ORDER,
  PROJECT_SELECT,
} from './projects.constants'
import { canSeeAllProjects, toProject } from './projects.utils'

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async list({ workspace, role }: WorkspaceContext): Promise<ProjectsResponse> {
    if (!canSeeAllProjects(role)) return { projects: [] }

    const rows = await this.prisma.project.findMany({
      where: { workspaceId: workspace.id },
      select: PROJECT_SELECT,
      orderBy: [...PROJECT_ORDER],
    })

    return { projects: rows.map(toProject) }
  }

  async open(
    { workspace, role }: WorkspaceContext,
    key: string,
  ): Promise<ProjectResponse> {
    if (!canSeeAllProjects(role)) {
      throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)
    }

    const row = await this.prisma.project.findFirst({
      where: { workspaceId: workspace.id, key },
      select: PROJECT_SELECT,
    })

    if (!row) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)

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
}
