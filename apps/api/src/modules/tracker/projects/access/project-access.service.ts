import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { ERROR_CODE } from '@atrium/shared'
import { isWorkspaceEditor, type WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService, type DbClient } from '@common/prisma'
import {
  PROJECT_ARCHIVED_MESSAGE,
  PROJECT_NOT_FOUND_MESSAGE,
  PROJECT_ORDER,
  PROJECT_SELECT,
} from '../projects.constants'
import type { ProjectRow } from '../projects.types'
import {
  toProjectsOfUserWhere,
  toVisibleProjectsWhere,
} from './project-access.utils'

@Injectable()
export class ProjectAccessService {
  constructor(private readonly prisma: PrismaService) {}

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

  async findVisibleToEditor(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<ProjectRow> {
    if (!isWorkspaceEditor(context.role)) {
      throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)
    }

    return this.findVisible(context, userId, key)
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

  async assertActive(
    projectId: string,
    client: DbClient<'project'> = this.prisma,
  ): Promise<void> {
    const row = await client.project.findFirst({
      where: { id: projectId },
      select: { archivedAt: true },
    })

    if (!row) throw new NotFoundException(PROJECT_NOT_FOUND_MESSAGE)

    if (!row.archivedAt) return

    throw new ConflictException({
      message: PROJECT_ARCHIVED_MESSAGE,
      code: ERROR_CODE.PROJECT_ARCHIVED,
    })
  }

  findVisibleActive(
    context: WorkspaceContext,
    userId: string,
  ): Promise<ProjectRow[]> {
    return this.prisma.project.findMany({
      where: { ...toVisibleProjectsWhere(context, userId), archivedAt: null },
      select: PROJECT_SELECT,
      orderBy: [...PROJECT_ORDER],
    })
  }

  async canSee(userId: string, projectId: string): Promise<boolean> {
    const count = await this.prisma.project.count({
      where: { id: projectId, ...toProjectsOfUserWhere(userId) },
    })

    return count > 0
  }
}
