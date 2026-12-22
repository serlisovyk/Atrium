import { Injectable } from '@nestjs/common'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import {
  MEMBERSHIP_SELECT,
  VIEWING_MEMBERSHIP_SELECT,
  WORKSPACE_CONTEXT_SELECT,
  WORKSPACE_EDITOR_ROLES,
} from './workspace-access.constants'
import type {
  ViewingMembership,
  WorkspaceContext,
  WorkspaceMembership,
} from './workspace-access.types'

@Injectable()
export class WorkspaceAccessRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectMembership(
    userId: string,
    workspaceId: string,
  ): Promise<WorkspaceMembership | null> {
    return this.prisma.db.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: MEMBERSHIP_SELECT,
    })
  }

  selectContextBySlug(
    userId: string,
    slug: string,
  ): Promise<WorkspaceContext | null> {
    return this.prisma.db.membership.findFirst({
      where: { userId, workspace: { slug } },
      select: WORKSPACE_CONTEXT_SELECT,
    })
  }

  async selectUserIdByEmail(
    workspaceId: string,
    email: string,
  ): Promise<string | null> {
    const membership = await this.prisma.db.membership.findFirst({
      where: { workspaceId, user: { email } },
      select: { userId: true },
    })

    return membership?.userId ?? null
  }

  async existsFullMembership(userId: string, workspaceId: string): Promise<boolean> {
    const count = await this.prisma.db.membership.count({
      where: { userId, workspaceId, role: { not: WORKSPACE_ROLE.GUEST } },
    })

    return count > 0
  }

  async selectEditorIds(workspaceId: string): Promise<string[]> {
    const editors = await this.prisma.db.membership.findMany({
      where: { workspaceId, role: { in: [...WORKSPACE_EDITOR_ROLES] } },
      select: { userId: true },
    })

    return editors.map(({ userId }) => userId)
  }

  async selectProjectViewerIds(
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

  async selectWorkspaceIds(ids: string[]): Promise<string[]> {
    const workspaces = await this.prisma.db.workspace.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    })

    return workspaces.map(({ id }) => id)
  }

  selectViewingMemberships(
    userIds: readonly string[],
    workspaceIds: readonly string[],
  ): Promise<ViewingMembership[]> {
    return this.prisma.db.membership.findMany({
      where: {
        userId: { in: [...userIds] },
        workspaceId: { in: [...workspaceIds] },
      },
      select: VIEWING_MEMBERSHIP_SELECT,
    })
  }
}
