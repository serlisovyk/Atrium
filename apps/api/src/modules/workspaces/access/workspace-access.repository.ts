import { Injectable } from '@nestjs/common'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import {
  MEMBERSHIP_SELECT,
  WORKSPACE_CONTEXT_SELECT,
} from './workspace-access.constants'
import type { WorkspaceContext, WorkspaceMembership } from './workspace-access.types'

@Injectable()
export class WorkspaceAccessRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMembership(
    userId: string,
    workspaceId: string,
  ): Promise<WorkspaceMembership | null> {
    return this.prisma.db.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: MEMBERSHIP_SELECT,
    })
  }

  findContextBySlug(userId: string, slug: string): Promise<WorkspaceContext | null> {
    return this.prisma.db.membership.findFirst({
      where: { userId, workspace: { slug } },
      select: WORKSPACE_CONTEXT_SELECT,
    })
  }

  async hasFullMembership(userId: string, workspaceId: string): Promise<boolean> {
    const count = await this.prisma.db.membership.count({
      where: { userId, workspaceId, role: { not: WORKSPACE_ROLE.GUEST } },
    })

    return count > 0
  }

  async findProjectViewerIds(
    workspaceId: string,
    projectId: string,
  ): Promise<string[]> {
    const viewers = await this.prisma.db.membership.findMany({
      where: {
        workspaceId,
        OR: [
          { role: { not: WORKSPACE_ROLE.GUEST } },
          { projects: { some: { projectId } } },
        ],
      },
      select: { userId: true },
    })

    return viewers.map(({ userId }) => userId)
  }
}
