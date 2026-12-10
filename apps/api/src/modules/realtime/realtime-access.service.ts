import { Injectable } from '@nestjs/common'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { toVisibleProjectsWhere } from '@modules/tracker/projects/access'
import { PrismaService } from '@common/prisma'

@Injectable()
export class RealtimeAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async canJoinWorkspace(userId: string, workspaceId: string): Promise<boolean> {
    const count = await this.prisma.membership.count({
      where: { userId, workspaceId, role: { not: WORKSPACE_ROLE.GUEST } },
    })

    return count > 0
  }

  async canJoinProject(userId: string, projectId: string): Promise<boolean> {
    const membership = await this.prisma.membership.findFirst({
      where: { userId, workspace: { projects: { some: { id: projectId } } } },
      select: { role: true, workspaceId: true },
    })

    if (!membership) return false

    const { role, workspaceId } = membership

    const count = await this.prisma.project.count({
      where: {
        ...toVisibleProjectsWhere({ workspace: { id: workspaceId }, role }, userId),
        id: projectId,
      },
    })

    return count > 0
  }
}
