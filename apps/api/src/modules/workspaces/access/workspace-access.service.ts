import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type { WorkspaceRole } from '@atrium/shared'
import { WorkspaceAccessRepository } from './workspace-access.repository'
import { canViewProject, toMembershipsByKey } from './workspace-access.utils'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WORKSPACE_FORBIDDEN_MESSAGE,
  WORKSPACE_NOT_FOUND_MESSAGE,
} from './workspace-access.constants'
import type {
  ProjectViewRequest,
  WorkspaceContext,
  WorkspaceMembership,
} from './workspace-access.types'

@Injectable()
export class WorkspaceAccessService {
  constructor(
    private readonly workspaceAccessRepository: WorkspaceAccessRepository,
  ) {}

  findMember(
    userId: string,
    workspaceId: string,
  ): Promise<WorkspaceMembership | null> {
    return this.workspaceAccessRepository.selectMembership(userId, workspaceId)
  }

  findMemberIdByEmail(workspaceId: string, email: string): Promise<string | null> {
    return this.workspaceAccessRepository.selectUserIdByEmail(workspaceId, email)
  }

  async resolveMemberIdByEmail(workspaceId: string, email: string): Promise<string> {
    const userId = await this.findMemberIdByEmail(workspaceId, email)

    if (!userId) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    return userId
  }

  findContext(userId: string, slug: string): Promise<WorkspaceContext | null> {
    return this.workspaceAccessRepository.selectContextBySlug(userId, slug)
  }

  async resolveMember(
    userId: string,
    slug: string,
    roles: WorkspaceRole[] = [],
  ): Promise<WorkspaceContext> {
    const context = await this.findContext(userId, slug)

    if (!context) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

    if (roles.length > 0 && !roles.includes(context.role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    return context
  }

  isFullMember(userId: string, workspaceId: string): Promise<boolean> {
    return this.workspaceAccessRepository.existsFullMembership(userId, workspaceId)
  }

  findExistingIds(workspaceIds: string[]): Promise<string[]> {
    return this.workspaceAccessRepository.selectWorkspaceIds(workspaceIds)
  }

  findEditorIds(workspaceId: string): Promise<string[]> {
    return this.workspaceAccessRepository.selectEditorIds(workspaceId)
  }

  findProjectViewerIds(workspaceId: string, projectId: string): Promise<string[]> {
    return this.workspaceAccessRepository.selectProjectViewerIds(
      workspaceId,
      projectId,
    )
  }

  async canViewProjects(
    requests: readonly ProjectViewRequest[],
  ): Promise<boolean[]> {
    if (requests.length === 0) return []

    const memberships =
      await this.workspaceAccessRepository.selectViewingMemberships(
        requests.map(({ userId }) => userId),
        requests.map(({ workspaceId }) => workspaceId),
      )

    const byKey = toMembershipsByKey(memberships)

    return requests.map((request) => canViewProject(request, byKey))
  }
}
