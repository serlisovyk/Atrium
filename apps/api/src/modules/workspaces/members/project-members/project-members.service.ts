import { Injectable } from '@nestjs/common'
import {
  type ProjectMembersQuery,
  type ProjectMembersResponse,
} from '@atrium/shared'
import { AvatarUrlsService } from '@modules/platform/files/avatars'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { MembersRepository } from '../members.repository'
import { toProjectMember } from '../members.utils'

@Injectable()
export class ProjectMembersService {
  constructor(
    private readonly membersRepository: MembersRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly avatarUrlsService: AvatarUrlsService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    request: ProjectMembersQuery,
  ): Promise<ProjectMembersResponse> {
    const { query, cursor, pageSize } = request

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

    const hasMore = rows.length > pageSize

    const nextCursor = hasMore && last ? last.user.id : null

    const toAvatarUrl = await this.avatarUrlsService.createLookup(
      page.map(({ user }) => user.avatarFile),
    )

    const members = page.map((row) => toProjectMember(row, toAvatarUrl))

    return { members, nextCursor }
  }
}
