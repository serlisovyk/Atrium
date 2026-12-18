import { Injectable } from '@nestjs/common'
import {
  PROJECT_MEMBERS_LIMIT,
  type ProjectMembersQuery,
  type ProjectMembersResponse,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { MembershipsRepository } from '../memberships.repository'
import { toProjectMember } from '../members.utils'

@Injectable()
export class ProjectMembersService {
  constructor(
    private readonly membershipsRepository: MembershipsRepository,
    private readonly projectAccessService: ProjectAccessService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    { query }: ProjectMembersQuery,
  ): Promise<ProjectMembersResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const rows = await this.membershipsRepository.findOfProject(
      context.workspace.id,
      projectId,
      query,
      PROJECT_MEMBERS_LIMIT,
    )

    return { members: rows.map(toProjectMember) }
  }
}
