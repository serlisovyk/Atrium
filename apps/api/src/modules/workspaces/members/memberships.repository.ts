import { Injectable } from '@nestjs/common'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { toProjectMembersWhere } from './members.utils'
import {
  MEMBER_ORDER,
  PROJECT_MEMBER_ORDER,
  MEMBER_SELECT,
  MEMBER_WORKSPACE_SELECT,
} from './members.constants'
import type { MemberRow, MemberWorkspaceRow } from './members.types'

@Injectable()
export class MembershipsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOfWorkspace(workspaceId: string): Promise<MemberRow[]> {
    return this.prisma.db.membership.findMany({
      where: { workspaceId },
      select: MEMBER_SELECT,
      orderBy: [...MEMBER_ORDER],
    })
  }

  findOfProject(
    workspaceId: string,
    projectId: string,
    searchTerm: string | undefined,
    take: number,
  ): Promise<MemberRow[]> {
    return this.prisma.db.membership.findMany({
      where: toProjectMembersWhere(workspaceId, projectId, searchTerm),
      select: MEMBER_SELECT,
      orderBy: [...PROJECT_MEMBER_ORDER],
      take,
    })
  }

  findMember(workspaceId: string, userId: string): Promise<MemberRow | null> {
    return this.prisma.db.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: MEMBER_SELECT,
    })
  }

  findWorkspacesOfUser(userId: string): Promise<MemberWorkspaceRow[]> {
    return this.prisma.db.membership.findMany({
      where: { userId },
      select: MEMBER_WORKSPACE_SELECT,
      orderBy: { createdAt: 'asc' },
    })
  }

  async findUserIds(workspaceId: string): Promise<string[]> {
    const members = await this.prisma.db.membership.findMany({
      where: { workspaceId },
      select: { userId: true },
    })

    return members.map(({ userId }) => userId)
  }

  async addOwner(workspaceId: string, userId: string): Promise<void> {
    await this.prisma.db.membership.create({
      data: { userId, workspaceId, role: WORKSPACE_ROLE.OWNER },
    })
  }

  async join(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.membership.createMany({
      data: [{ userId, workspaceId, role }],
      skipDuplicates: true,
    })

    return count > 0
  }

  async promoteToOwner(workspaceId: string, userId: string): Promise<boolean> {
    const { count } = await this.prisma.db.membership.updateMany({
      where: { userId, workspaceId, role: { not: WORKSPACE_ROLE.OWNER } },
      data: { role: WORKSPACE_ROLE.OWNER },
    })

    return count > 0
  }

  async demoteOwner(workspaceId: string, userId: string): Promise<boolean> {
    const { count } = await this.prisma.db.membership.updateMany({
      where: { userId, workspaceId, role: WORKSPACE_ROLE.OWNER },
      data: { role: WORKSPACE_ROLE.ADMIN },
    })

    return count > 0
  }

  async changeRole(
    workspaceId: string,
    userId: string,
    from: WorkspaceRole,
    to: WorkspaceRole,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.membership.updateMany({
      where: { userId, workspaceId, role: from },
      data: { role: to },
    })

    return count > 0
  }

  async deleteWithRole(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.membership.deleteMany({
      where: { userId, workspaceId, role },
    })

    return count > 0
  }
}
