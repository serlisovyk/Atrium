import { Injectable } from '@nestjs/common'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { lockMembershipsOfUser } from './members.sql'
import { toProjectMembersWhere } from './members.utils'
import {
  MEMBER_ORDER,
  PROJECT_MEMBER_ORDER,
  MEMBER_SELECT,
  MEMBER_WORKSPACE_SELECT,
  MEMBER_WORKSPACE_ORDER,
} from './members.constants'
import type {
  LockedMembership,
  MemberRow,
  MemberWorkspaceRow,
} from './members.types'

@Injectable()
export class MembersRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectOfWorkspace(workspaceId: string): Promise<MemberRow[]> {
    return this.prisma.db.membership.findMany({
      where: { workspaceId },
      select: MEMBER_SELECT,
      orderBy: [...MEMBER_ORDER],
    })
  }

  selectOfProject(
    workspaceId: string,
    projectId: string,
    searchTerm: string | undefined,
    take: number,
    after: string | undefined,
  ): Promise<MemberRow[]> {
    return this.prisma.db.membership.findMany({
      where: toProjectMembersWhere(workspaceId, projectId, searchTerm),
      select: MEMBER_SELECT,
      orderBy: [...PROJECT_MEMBER_ORDER],
      ...(after && {
        cursor: { userId_workspaceId: { userId: after, workspaceId } },
        skip: 1,
      }),
      take,
    })
  }

  countOfWorkspace(workspaceId: string): Promise<number> {
    return this.prisma.db.membership.count({ where: { workspaceId } })
  }

  selectMember(workspaceId: string, userId: string): Promise<MemberRow | null> {
    return this.prisma.db.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: MEMBER_SELECT,
    })
  }

  selectWorkspacesOfUser(userId: string): Promise<MemberWorkspaceRow[]> {
    return this.prisma.db.membership.findMany({
      where: { userId },
      select: MEMBER_WORKSPACE_SELECT,
      orderBy: [...MEMBER_WORKSPACE_ORDER],
    })
  }

  async selectUserIds(workspaceId: string): Promise<string[]> {
    const members = await this.prisma.db.membership.findMany({
      where: { workspaceId },
      select: { userId: true },
    })

    return members.map(({ userId }) => userId)
  }

  lockOfUser(userId: string): Promise<LockedMembership[]> {
    return this.prisma.db.$queryRaw<LockedMembership[]>(
      lockMembershipsOfUser(userId),
    )
  }

  async selectSharedIds(
    workspaceIds: readonly string[],
    userId: string,
  ): Promise<string[]> {
    const groups = await this.prisma.db.membership.groupBy({
      by: ['workspaceId'],
      where: { workspaceId: { in: [...workspaceIds] }, userId: { not: userId } },
    })

    return groups.map(({ workspaceId }) => workspaceId)
  }

  async insertOwner(workspaceId: string, userId: string): Promise<void> {
    await this.prisma.db.membership.create({
      data: { userId, workspaceId, role: WORKSPACE_ROLE.OWNER },
    })
  }

  async insertMember(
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

  async updateRole(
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
