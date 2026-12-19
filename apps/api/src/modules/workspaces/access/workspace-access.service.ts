import { Injectable } from '@nestjs/common'
import { WorkspaceAccessRepository } from './workspace-access.repository'
import type { WorkspaceContext, WorkspaceMembership } from './workspace-access.types'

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

  findContext(userId: string, slug: string): Promise<WorkspaceContext | null> {
    return this.workspaceAccessRepository.selectContextBySlug(userId, slug)
  }

  isFullMember(userId: string, workspaceId: string): Promise<boolean> {
    return this.workspaceAccessRepository.existsFullMembership(userId, workspaceId)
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
}
