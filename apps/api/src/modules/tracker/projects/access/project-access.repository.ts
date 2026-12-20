import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { PROJECT_ORDER, PROJECT_SELECT } from '../projects.constants'
import type { ProjectRow } from '../projects.types'
import {
  toProjectsOfUserWhere,
  toVisibleProjectsWhere,
} from './project-access.utils'
import { PROJECT_ARCHIVED_SELECT } from './project-access.constants'
import type { ProjectArchivedRow, ProjectVisibility } from './project-access.types'

@Injectable()
export class ProjectAccessRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectVisibleByKey(
    visibility: ProjectVisibility,
    userId: string,
    key: string,
  ): Promise<ProjectRow | null> {
    return this.prisma.db.project.findFirst({
      where: { ...toVisibleProjectsWhere(visibility, userId), key },
      select: PROJECT_SELECT,
    })
  }

  selectArchivedAt(projectId: string): Promise<ProjectArchivedRow | null> {
    return this.prisma.db.project.findFirst({
      where: { id: projectId },
      select: PROJECT_ARCHIVED_SELECT,
    })
  }

  selectVisibleActive(
    visibility: ProjectVisibility,
    userId: string,
  ): Promise<ProjectRow[]> {
    return this.prisma.db.project.findMany({
      where: { ...toVisibleProjectsWhere(visibility, userId), archivedAt: null },
      select: PROJECT_SELECT,
      orderBy: [...PROJECT_ORDER],
    })
  }

  async existsVisibleToUser(userId: string, projectId: string): Promise<boolean> {
    const count = await this.prisma.db.project.count({
      where: { id: projectId, ...toProjectsOfUserWhere(userId) },
    })

    return count > 0
  }
}
