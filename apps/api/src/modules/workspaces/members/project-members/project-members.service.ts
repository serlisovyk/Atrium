import { Injectable } from '@nestjs/common'
import {
  type ProjectMembersQuery,
  type ProjectMembersResponse,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { MembersRepository } from '../members.repository'
import { toProjectMember } from '../members.utils'

@Injectable()
export class ProjectMembersService {
  constructor(
    private readonly membersRepository: MembersRepository,
    private readonly projectAccessService: ProjectAccessService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    { query, cursor, pageSize }: ProjectMembersQuery,
  ): Promise<ProjectMembersResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const rows = await this.membersRepository.selectOfProject(
      context.workspace.id,
      projectId,
      query,
      pageSize + 1,
      cursor,
    )

    const page = rows.slice(0, pageSize)

    const last = page.at(-1)

    const nextCursor = rows.length > pageSize && last ? last.user.id : null

    return { members: page.map(toProjectMember), nextCursor }
  }
}
